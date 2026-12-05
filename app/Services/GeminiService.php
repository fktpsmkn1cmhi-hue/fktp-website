<?php

namespace App\Services;

use App\Exceptions\GeminiException;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Http\Client\RequestException;
use Illuminate\Http\Client\Response;
use Illuminate\Support\Facades\Http;
use Throwable;

class GeminiService
{
    /**
     * Mengirim prompt atau riwayat percakapan ke Google Gemini API dan mengembalikan teks hasil beserta informasi token.
     *
     * @param  string|array<int, array<string, mixed>>  $prompt
     * @param  array{thinking?: bool, temperature?: float, systemInstruction?: string}  $options
     * @return array{text: string, usage: array{promptTokenCount: int, candidatesTokenCount: int, thoughtsTokenCount: int, totalTokenCount: int}}
     *
     * @throws GeminiException
     */
    public function generate(string|array $prompt, array $options = []): array
    {
        $apiKey = config('services.gemini.key');
        $model = config('services.gemini.model', 'gemini-3.8-flash');

        if (empty($apiKey)) {
            throw new GeminiException('Kunci API Gemini (services.gemini.key) belum dikonfigurasi.');
        }

        $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent";

        if (is_array($prompt)) {
            $contents = $prompt;
        } else {
            $contents = [
                [
                    'parts' => [
                        ['text' => $prompt],
                    ],
                ],
            ];
        }

        $body = [
            'contents' => $contents,
        ];

        if (! empty($options['systemInstruction'])) {
            $body['systemInstruction'] = [
                'parts' => [
                    ['text' => (string) $options['systemInstruction']],
                ],
            ];
        }

        $generationConfig = [];

        if (isset($options['temperature'])) {
            $generationConfig['temperature'] = (float) $options['temperature'];
        }

        $thinking = $options['thinking'] ?? false;
        if ($thinking) {
            $generationConfig['thinkingConfig'] = [
                'thinkingLevel' => 'medium',
            ];
        } else {
            // Mode thinking terendah yang didukung oleh Gemini 3.8 Flash adalah 'low'
            $generationConfig['thinkingConfig'] = [
                'thinkingLevel' => 'low',
            ];
        }

        $body['generationConfig'] = $generationConfig;

        $response = $this->sendRequest($model, $body, $apiKey);

        // Jika model utama mengalami 503 (High Demand) atau 429 (Kuota harian model tertentu habis)
        if (in_array($response->status(), [503, 429], true) && $model !== 'gemini-3.5-flash') {
            $fallbackResponse = $this->sendRequest('gemini-3.5-flash', $body, $apiKey);
            if ($fallbackResponse->successful()) {
                $response = $fallbackResponse;
            }
        }

        if ($response->failed()) {
            $status = $response->status();
            $errorBody = $response->body();

            if (in_array($status, [401, 403], true)) {
                throw new GeminiException("Autentikasi Gemini API gagal (HTTP {$status}): {$errorBody}", $status);
            }

            if ($status === 429) {
                throw new GeminiException("Batas kuota Gemini API terlampaui (HTTP 429): {$errorBody}", 429);
            }

            throw new GeminiException("Gemini API mengembalikan kesalahan (HTTP {$status}): {$errorBody}", $status);
        }

        $json = $response->json();
        if (! is_array($json)) {
            throw new GeminiException('Format respons dari Gemini API tidak valid (bukan JSON).');
        }

        $candidate = $json['candidates'][0] ?? null;
        if (! $candidate || ! isset($candidate['content']['parts'][0]['text'])) {
            $finishReason = $candidate['finishReason'] ?? 'UNKNOWN';
            throw new GeminiException("Respons Gemini tidak mengandung teks jawaban yang diharapkan (finishReason: {$finishReason}).");
        }

        $text = (string) $candidate['content']['parts'][0]['text'];
        $usage = $json['usageMetadata'] ?? [];

        return [
            'text' => trim($text),
            'usage' => [
                'promptTokenCount' => (int) ($usage['promptTokenCount'] ?? 0),
                'candidatesTokenCount' => (int) ($usage['candidatesTokenCount'] ?? 0),
                'thoughtsTokenCount' => (int) ($usage['thoughtsTokenCount'] ?? 0),
                'totalTokenCount' => (int) ($usage['totalTokenCount'] ?? 0),
            ],
        ];
    }

    /**
     * Mengirim HTTP request ke endpoint Gemini API dengan retry jaringan.
     *
     * @param  array<string, mixed>  $body
     */
    protected function sendRequest(string $model, array $body, string $apiKey): Response
    {
        $url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent";

        try {
            return Http::timeout(30)
                ->withHeaders([
                    'x-goog-api-key' => $apiKey,
                    'Content-Type' => 'application/json',
                ])
                ->retry(2, 500, function (Throwable $exception) {
                    if ($exception instanceof RequestException) {
                        $status = $exception->response?->status();
                        // Jangan retry untuk error auth atau kuota
                        if (in_array($status, [401, 403, 429], true)) {
                            return false;
                        }
                    }

                    return true;
                }, throw: false)
                ->post($url, $body);
        } catch (ConnectionException $e) {
            throw new GeminiException('Koneksi ke Gemini API gagal atau batas waktu (timeout) terlampaui.', 0, $e);
        } catch (Throwable $e) {
            throw new GeminiException('Terjadi kesalahan jaringan saat menghubungi Gemini API: '.$e->getMessage(), 0, $e);
        }
    }
}
