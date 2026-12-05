<?php

use App\Exceptions\GeminiException;
use App\Services\GeminiService;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    Config::set('services.gemini.key', 'fake-gemini-key');
    Config::set('services.gemini.model', 'gemini-3.8-flash');
});

test('berhasil memanggil gemini dan mengekstrak teks serta usage token', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [
                [
                    'content' => [
                        'parts' => [
                            ['text' => 'Halo! Ini adalah jawaban dari Gemini.'],
                        ],
                    ],
                    'finishReason' => 'STOP',
                ],
            ],
            'usageMetadata' => [
                'promptTokenCount' => 15,
                'candidatesTokenCount' => 25,
                'thoughtsTokenCount' => 0,
                'totalTokenCount' => 40,
            ],
        ], 200),
    ]);

    $service = new GeminiService;
    $result = $service->generate('Halo Gemini');

    expect($result['text'])->toBe('Halo! Ini adalah jawaban dari Gemini.')
        ->and($result['usage']['promptTokenCount'])->toBe(15)
        ->and($result['usage']['candidatesTokenCount'])->toBe(25)
        ->and($result['usage']['thoughtsTokenCount'])->toBe(0)
        ->and($result['usage']['totalTokenCount'])->toBe(40);

    Http::assertSent(function ($request) {
        $body = $request->data();

        return $request->hasHeader('x-goog-api-key', 'fake-gemini-key')
            && $body['generationConfig']['thinkingConfig']['thinkingLevel'] === 'low';
    });
});

test('mengirimkan thinkingLevel medium saat thinking bernilai true', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [
                [
                    'content' => [
                        'parts' => [
                            ['text' => 'Jawaban dengan reasoning.'],
                        ],
                    ],
                ],
            ],
            'usageMetadata' => [
                'promptTokenCount' => 10,
                'candidatesTokenCount' => 20,
                'thoughtsTokenCount' => 50,
                'totalTokenCount' => 80,
            ],
        ], 200),
    ]);

    $service = new GeminiService;
    $result = $service->generate('Analisis mendalam', ['thinking' => true]);

    expect($result['text'])->toBe('Jawaban dengan reasoning.')
        ->and($result['usage']['thoughtsTokenCount'])->toBe(50);

    Http::assertSent(function ($request) {
        $body = $request->data();

        return $body['generationConfig']['thinkingConfig']['thinkingLevel'] === 'medium';
    });
});

test('melempar exception jika apiKey belum dikonfigurasi', function () {
    Config::set('services.gemini.key', null);

    $service = new GeminiService;
    $service->generate('Halo');
})->throws(GeminiException::class, 'Kunci API Gemini (services.gemini.key) belum dikonfigurasi.');

test('melempar exception jika respons 401 unauthorized', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'error' => [
                'code' => 401,
                'message' => 'API key not valid.',
            ],
        ], 401),
    ]);

    $service = new GeminiService;
    $service->generate('Halo');
})->throws(GeminiException::class, 'Autentikasi Gemini API gagal (HTTP 401)');

test('melempar exception jika respons 429 quota terlampaui', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'error' => [
                'code' => 429,
                'message' => 'Resource has been exhausted.',
            ],
        ], 429),
    ]);

    $service = new GeminiService;
    $service->generate('Halo');
})->throws(GeminiException::class, 'Batas kuota Gemini API terlampaui (HTTP 429)');

test('melempar exception jika server mengembalikan error 500', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response('Internal Server Error', 500),
    ]);

    $service = new GeminiService;
    $service->generate('Halo');
})->throws(GeminiException::class, 'Gemini API mengembalikan kesalahan (HTTP 500)');

test('melempar exception jika koneksi timeout', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => fn () => throw new ConnectionException('cURL error 28: Operation timed out'),
    ]);

    $service = new GeminiService;
    $service->generate('Halo');
})->throws(GeminiException::class, 'Koneksi ke Gemini API gagal atau batas waktu (timeout) terlampaui.');

test('melempar exception jika struktur respons tidak memiliki candidate text', function () {
    Http::fake([
        'https://generativelanguage.googleapis.com/*' => Http::response([
            'candidates' => [],
        ], 200),
    ]);

    $service = new GeminiService;
    $service->generate('Halo');
})->throws(GeminiException::class, 'Respons Gemini tidak mengandung teks jawaban yang diharapkan');
