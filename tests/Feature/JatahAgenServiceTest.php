<?php

use App\Enums\Role;
use App\Models\JatahPemakaianAgen;
use App\Models\User;
use App\Services\JatahAgenService;
use Carbon\Carbon;

beforeEach(function () {
    $this->user = User::factory()->create(['role' => Role::Mentor]);
    $this->admin = User::factory()->create(['role' => Role::Admin]);
    $this->service = new JatahAgenService;
});

test('pengguna biasa memiliki jatah harian dan berkurang setiap dicatat', function () {
    $fitur = 'deskripsi_kegiatan';
    $limit = config("agen.limits.{$fitur}", 10);

    expect($this->service->bolehPakai($this->user, $fitur))->toBeTrue()
        ->and($this->service->sisaJatah($this->user, $fitur))->toBe($limit);

    $this->service->catatPemakaian($this->user, $fitur);

    expect($this->service->sisaJatah($this->user, $fitur))->toBe($limit - 1);
});

test('pengguna ditolak jika sudah mencapai batas maksimal kuota harian', function () {
    $fitur = 'kuis'; // default limit 5
    $limit = config("agen.limits.{$fitur}", 5);

    for ($i = 0; $i < $limit; $i++) {
        expect($this->service->bolehPakai($this->user, $fitur))->toBeTrue();
        $this->service->catatPemakaian($this->user, $fitur);
    }

    expect($this->service->bolehPakai($this->user, $fitur))->toBeFalse()
        ->and($this->service->sisaJatah($this->user, $fitur))->toBe(0);
});

test('admin tidak pernah dibatasi kuota pemakaian agen', function () {
    $fitur = 'kuis';

    for ($i = 0; $i < 20; $i++) {
        $this->service->catatPemakaian($this->admin, $fitur);
    }

    expect($this->service->bolehPakai($this->admin, $fitur))->toBeTrue()
        ->and($this->service->sisaJatah($this->admin, $fitur))->toBeGreaterThan(0);
});

test('jatah pemakaian otomatis reset di hari berikutnya', function () {
    $fitur = 'rekap_kegiatan';
    $yesterday = Carbon::now('Asia/Jakarta')->subDay()->toDateString();

    // Catat pemakaian kemarin sampai habis
    JatahPemakaianAgen::create([
        'user_id' => $this->user->id,
        'jenis_fitur' => $fitur,
        'tanggal' => $yesterday,
        'jumlah_pemakaian' => 10,
    ]);

    // Hari ini kuota harus tetap penuh
    expect($this->service->bolehPakai($this->user, $fitur))->toBeTrue()
        ->and($this->service->sisaJatah($this->user, $fitur))->toBe(config("agen.limits.{$fitur}", 10));
});

test('endpoint agen/jatah-saya mengembalikan daftar seluruh fitur hari ini', function () {
    $this->service->catatPemakaian($this->user, 'deskripsi_kegiatan');

    $response = $this->actingAs($this->user, 'sanctum')
        ->getJson('/api/agen/jatah-saya');

    $response->assertOk()
        ->assertJsonStructure([
            'message',
            'data' => [
                'user_id',
                'name',
                'role',
                'tanggal',
                'is_admin',
                'fitur' => [
                    'deskripsi_kegiatan' => ['label', 'limit', 'terpakai', 'sisa', 'boleh_pakai'],
                    'rekap_kegiatan',
                    'rekomendasi',
                    'status_anggota',
                    'draf_pesan',
                    'tanya_jawab_materi',
                    'kuis',
                    'chat',
                ],
            ],
        ]);

    expect($response->json('data.fitur.deskripsi_kegiatan.terpakai'))->toBe(1);
});
