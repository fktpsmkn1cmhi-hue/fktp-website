<?php

use App\Enums\Role;
use App\Models\User;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    Config::set('services.gemini.key', 'fake-gemini-key');
    Config::set('services.gemini.model', 'gemini-3.8-flash');

    $this->admin = User::factory()->create(['role' => Role::Admin]);
    $this->mentor = User::factory()->create(['role' => Role::Mentor]);
    $this->pengurus = User::factory()->create(['role' => Role::Pengurus]);
    $this->anggota = User::factory()->create(['role' => Role::Anggota]);
});

test('tamu yang belum login tidak dapat mengakses ai playground dan diarahkan ke login', function () {
    $response = $this->get('/internal/ai-playground');

    $response->assertRedirect('/login');
});

test('pengguna bukan admin (mentor, pengurus, anggota) ditolak 403', function () {
    $this->actingAs($this->mentor)
        ->get('/internal/ai-playground')
        ->assertForbidden();

    $this->actingAs($this->pengurus)
        ->get('/internal/ai-playground')
        ->assertForbidden();

    $this->actingAs($this->anggota)
        ->get('/internal/ai-playground')
        ->assertForbidden();
});

test('admin dapat mengakses halaman ai playground dan melihat catatan peringatan', function () {
    $response = $this->actingAs($this->admin)
        ->get('/internal/ai-playground');

    $response->assertOk();
    $response->assertSee('AI Playground (Eksperimen Internal)');
    $response->assertSee('Halaman internal untuk testing, jangan dipakai untuk data sungguhan.');
});

test('admin dapat mengirim prompt dan menerima jawaban dari gemini yang disimpan ke session', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [
                [
                    'content' => [
                        'parts' => [
                            ['text' => 'Ini jawaban hasil eksperimen playground.'],
                        ],
                    ],
                ],
            ],
            'usageMetadata' => [
                'promptTokenCount' => 12,
                'candidatesTokenCount' => 20,
                'thoughtsTokenCount' => 0,
                'totalTokenCount' => 32,
            ],
        ], 200),
    ]);

    $response = $this->actingAs($this->admin)
        ->post('/internal/ai-playground', [
            'prompt' => 'Tuliskan slogan untuk FKTP',
            'thinking' => '0',
        ]);

    $response->assertRedirect(route('internal.ai-playground.index'));
    $response->assertSessionHas('latest_result');
    $response->assertSessionHas('ai_playground_history');

    $history = session('ai_playground_history');
    expect($history)->toHaveCount(1)
        ->and($history[0]['prompt'])->toBe('Tuliskan slogan untuk FKTP')
        ->and($history[0]['text'])->toBe('Ini jawaban hasil eksperimen playground.')
        ->and($history[0]['usage']['totalTokenCount'])->toBe(32);

    $pageResponse = $this->actingAs($this->admin)->get('/internal/ai-playground');
    $pageResponse->assertSee('Ini jawaban hasil eksperimen playground.');
    $pageResponse->assertSee('32');
});

test('menampilkan error secara jelas jika gemini api gagal saat submit', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response('Server Busy', 503),
    ]);

    $response = $this->actingAs($this->admin)
        ->from('/internal/ai-playground')
        ->post('/internal/ai-playground', [
            'prompt' => 'Tes error',
        ]);

    $response->assertRedirect(route('internal.ai-playground.index'));
    $response->assertSessionHasErrors(['gemini']);
});

test('admin dapat membersihkan riwayat percobaan di session', function () {
    $this->actingAs($this->admin)
        ->withSession([
            'ai_playground_history' => [
                ['id' => '1', 'prompt' => 'tes 1', 'text' => 'ans 1', 'thinking' => false, 'duration_ms' => 100, 'usage' => ['totalTokenCount' => 10], 'created_at' => '12:00:00 24/09/2026'],
            ],
        ])
        ->delete('/internal/ai-playground/history')
        ->assertRedirect(route('internal.ai-playground.index'))
        ->assertSessionMissing('ai_playground_history');
});
