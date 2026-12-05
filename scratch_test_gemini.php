<?php

require __DIR__.'/vendor/autoload.php';
$app = require_once __DIR__.'/bootstrap/app.php';
$kernel = $app->make(Kernel::class);
$kernel->bootstrap();

use Illuminate\Contracts\Console\Kernel;
use Illuminate\Http\Client\RequestException;
use Illuminate\Support\Facades\Http;

$apiKey = config('services.gemini.key');
$model = config('services.gemini.model');
$url = "https://generativelanguage.googleapis.com/v1beta/models/{$model}:generateContent";

echo "Testing Http::retry with 503 backoff...\n";

try {
    $res = Http::timeout(30)
        ->withHeaders([
            'x-goog-api-key' => $apiKey,
            'Content-Type' => 'application/json',
        ])
        ->retry(3, 1000, function (Throwable $e) {
            if ($e instanceof RequestException) {
                $status = $e->response?->status();
                echo "Request failed with status $status, evaluating retry...\n";
                if (in_array($status, [401, 403, 429], true)) {
                    return false;
                }
            }
            echo "Retrying...\n";

            return true;
        }, throw: true)
        ->post($url, [
            'contents' => [
                ['parts' => [['text' => 'Halo! Jawab singkat: OK']]],
            ],
            'generationConfig' => [
                'thinkingConfig' => [
                    'thinkingLevel' => 'low',
                ],
            ],
        ]);

    echo 'SUCCESS: '.$res->json()['candidates'][0]['content']['parts'][0]['text']."\n";
    echo 'Usage: '.json_encode($res->json()['usageMetadata'])."\n";
} catch (Throwable $e) {
    echo 'Caught: '.$e->getMessage()."\n";
    if ($e instanceof RequestException) {
        echo 'Response body: '.$e->response?->body()."\n";
    }
}
