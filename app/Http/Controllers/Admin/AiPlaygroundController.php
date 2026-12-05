<?php

namespace App\Http\Controllers\Admin;

use App\Exceptions\GeminiException;
use App\Http\Controllers\Controller;
use App\Services\GeminiService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\View\View;
use Throwable;

class AiPlaygroundController extends Controller
{
    public function index(Request $request): View
    {
        $history = $request->session()->get('ai_playground_history', []);
        $latestResult = $request->session()->get('latest_result');

        return view('internal.ai-playground', [
            'history' => $history,
            'latestResult' => $latestResult,
        ]);
    }

    public function store(Request $request, GeminiService $gemini): RedirectResponse
    {
        $validated = $request->validate([
            'prompt' => ['required', 'string', 'max:10000'],
            'thinking' => ['nullable', 'boolean'],
        ]);

        $prompt = $validated['prompt'];
        $thinking = $request->boolean('thinking');

        $startTime = microtime(true);

        try {
            $result = $gemini->generate($prompt, [
                'thinking' => $thinking,
            ]);

            $durationMs = (int) round((microtime(true) - $startTime) * 1000);

            $entry = [
                'id' => uniqid('pg_', true),
                'prompt' => $prompt,
                'thinking' => $thinking,
                'text' => $result['text'],
                'usage' => $result['usage'],
                'duration_ms' => $durationMs,
                'created_at' => now('Asia/Jakarta')->format('H:i:s d/m/Y'),
            ];

            $history = $request->session()->get('ai_playground_history', []);
            array_unshift($history, $entry);
            $history = array_slice($history, 0, 5);

            $request->session()->put('ai_playground_history', $history);
            $request->session()->flash('latest_result', $entry);

            return redirect()->route('internal.ai-playground.index')->with('success', 'Prompt berhasil dieksekusi.');
        } catch (GeminiException $e) {
            return redirect()->route('internal.ai-playground.index')
                ->withInput()
                ->withErrors(['gemini' => $e->getMessage()]);
        } catch (Throwable $e) {
            return redirect()->route('internal.ai-playground.index')
                ->withInput()
                ->withErrors(['gemini' => 'Terjadi kesalahan sistem: '.$e->getMessage()]);
        }
    }

    public function clearHistory(Request $request): RedirectResponse
    {
        $request->session()->forget(['ai_playground_history', 'latest_result']);

        return redirect()->route('internal.ai-playground.index')->with('success', 'Riwayat percobaan playground berhasil dibersihkan.');
    }
}
