<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>AI Playground - FKTP Internal</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@500;600;700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" rel="stylesheet">
    <style>
        body { font-family: 'Plus Jakarta Sans', sans-serif; }
        h1, h2, h3, .font-heading { font-family: 'Outfit', sans-serif; }
        code, pre { font-family: 'JetBrains Mono', monospace; }
    </style>
</head>
<body class="bg-slate-900 text-slate-100 min-h-screen">
    <div class="max-w-6xl mx-auto px-4 py-8">
        <!-- Header -->
        <header class="flex flex-col md:flex-row md:items-center justify-between pb-6 mb-6 border-b border-slate-800 gap-4">
            <div>
                <div class="flex items-center gap-2">
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-500/20 text-amber-300 border border-amber-500/30">Admin Only</span>
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-500/20 text-blue-300 border border-blue-500/30">Gemini 3.8 Flash</span>
                </div>
                <h1 class="text-2xl font-bold tracking-tight text-white mt-1">AI Playground (Eksperimen Internal)</h1>
                <p class="text-sm text-slate-400 mt-1">
                    Uji coba prompt bebas langsung ke Gemini API tanpa membuat endpoint baru.
                </p>
            </div>
            <div class="flex items-center gap-3">
                <a href="{{ route('admin.dashboard') }}" class="px-3.5 py-2 text-sm font-medium rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors">
                    &larr; Kembali ke Dashboard
                </a>
            </div>
        </header>

        <!-- Warning Notice -->
        <div class="p-4 mb-6 rounded-xl bg-amber-950/40 border border-amber-700/50 flex items-start gap-3">
            <svg class="w-5 h-5 text-amber-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <div class="text-sm text-amber-200">
                <strong class="font-semibold">Catatan Penting:</strong> Halaman internal untuk testing, jangan dipakai untuk data sungguhan. Setiap request memotong kuota token Gemini API yang sama dengan sistem produksi.
            </div>
        </div>

        @if($errors->has('gemini'))
            <div class="p-4 mb-6 rounded-xl bg-rose-950/50 border border-rose-700/60 text-rose-200 flex items-start gap-3">
                <svg class="w-5 h-5 text-rose-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <div class="text-sm">
                    <div class="font-semibold text-rose-300 mb-0.5">Terjadi Kesalahan pada Pemanggilan Gemini API:</div>
                    <div class="font-mono text-xs break-all bg-rose-950/80 p-2 rounded border border-rose-800/60 mt-1">
                        {{ $errors->first('gemini') }}
                    </div>
                </div>
            </div>
        @endif

        @if(session('success'))
            <div class="p-3 mb-6 rounded-xl bg-emerald-950/40 border border-emerald-700/50 text-emerald-300 text-sm">
                {{ session('success') }}
            </div>
        @endif

        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <!-- Form Area (2 Kolom) -->
            <div class="lg:col-span-2 space-y-6">
                <div class="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/80 shadow-lg">
                    <form action="{{ route('internal.ai-playground.store') }}" method="POST">
                        @csrf
                        <div class="mb-4">
                            <label for="prompt" class="block text-sm font-semibold text-slate-200 mb-2">
                                Prompt Eksperimen:
                            </label>
                            <textarea
                                id="prompt"
                                name="prompt"
                                rows="6"
                                required
                                placeholder="Ketikkan instruksi atau pertanyaan untuk Gemini..."
                                class="w-full px-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm resize-y"
                            >{{ old('prompt') }}</textarea>
                            @error('prompt')
                                <p class="text-rose-400 text-xs mt-1">{{ $message }}</p>
                            @enderror
                        </div>

                        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-3 border-t border-slate-700">
                            <!-- Toggle Thinking -->
                            <label class="relative inline-flex items-center cursor-pointer select-none">
                                <input type="checkbox" name="thinking" value="1" class="sr-only peer" {{ old('thinking') ? 'checked' : '' }}>
                                <div class="w-11 h-6 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
                                <span class="ml-3 text-sm font-medium text-slate-300">
                                    Mode Thinking (Reasoning)
                                    <span class="block text-xs text-slate-400 font-normal">Aktifkan untuk analisis mendalam (memakan token lebih banyak)</span>
                                </span>
                            </label>

                            <!-- Tombol Submit -->
                            <button
                                type="submit"
                                id="btn-submit"
                                class="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-medium text-sm transition-all shadow-md hover:shadow-blue-500/20 active:scale-95 flex items-center justify-center gap-2"
                            >
                                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                </svg>
                                Kirim ke Gemini
                            </button>
                        </div>
                    </form>
                </div>

                <!-- Hasil Response Terbaru -->
                @if($latestResult)
                    <div class="p-5 rounded-2xl bg-slate-800/90 border border-blue-500/30 shadow-xl space-y-4">
                        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-700">
                            <h2 class="text-base font-bold text-blue-400 flex items-center gap-2">
                                <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path stroke-linecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                                </svg>
                                Hasil Respons Terkini
                            </h2>
                            <span class="text-xs text-slate-400">
                                Waktu respons: <strong class="text-emerald-400 font-mono">{{ $latestResult['duration_ms'] }} ms</strong>
                            </span>
                        </div>

                        <!-- Badge Metadata Token -->
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center text-xs">
                            <div class="p-2 rounded-lg bg-slate-900 border border-slate-700">
                                <span class="text-slate-400 block">Prompt Tokens</span>
                                <span class="font-mono font-bold text-slate-200">{{ number_format($latestResult['usage']['promptTokenCount']) }}</span>
                            </div>
                            <div class="p-2 rounded-lg bg-slate-900 border border-slate-700">
                                <span class="text-slate-400 block">Candidates Tokens</span>
                                <span class="font-mono font-bold text-blue-300">{{ number_format($latestResult['usage']['candidatesTokenCount']) }}</span>
                            </div>
                            <div class="p-2 rounded-lg bg-slate-900 border border-slate-700">
                                <span class="text-slate-400 block">Thoughts Tokens</span>
                                <span class="font-mono font-bold {{ $latestResult['usage']['thoughtsTokenCount'] > 0 ? 'text-purple-400' : 'text-slate-500' }}">
                                    {{ number_format($latestResult['usage']['thoughtsTokenCount']) }}
                                </span>
                            </div>
                            <div class="p-2 rounded-lg bg-slate-900 border border-slate-700">
                                <span class="text-slate-400 block">Total Tokens</span>
                                <span class="font-mono font-bold text-emerald-400">{{ number_format($latestResult['usage']['totalTokenCount']) }}</span>
                            </div>
                        </div>

                        <!-- Teks Jawaban -->
                        <div class="space-y-1">
                            <span class="text-xs font-semibold text-slate-400 uppercase tracking-wider">Teks Jawaban:</span>
                            <div class="p-4 rounded-xl bg-slate-950 border border-slate-800 text-slate-200 text-sm whitespace-pre-wrap leading-relaxed max-h-96 overflow-y-auto">
{{ $latestResult['text'] }}
                            </div>
                        </div>
                    </div>
                @endif
            </div>

            <!-- Sidebar Riwayat Percobaan (1 Kolom) -->
            <div class="space-y-4">
                <div class="p-5 rounded-2xl bg-slate-800/80 border border-slate-700/80 shadow-lg">
                    <div class="flex items-center justify-between pb-3 border-b border-slate-700 mb-3">
                        <h3 class="text-sm font-bold text-slate-200 flex items-center gap-1.5">
                            <svg class="w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path stroke-linecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            Riwayat Percobaan (5 Terakhir)
                        </h3>
                        @if(count($history) > 0)
                            <form action="{{ route('internal.ai-playground.clear-history') }}" method="POST" onsubmit="return confirm('Hapus seluruh riwayat percobaan playground?')">
                                @csrf
                                @method('DELETE')
                                <button type="submit" class="text-xs text-rose-400 hover:text-rose-300 underline">Bersihkan</button>
                            </form>
                        @endif
                    </div>

                    @forelse($history as $item)
                        <div class="p-3 mb-3 last:mb-0 rounded-xl bg-slate-900/90 border border-slate-700/70 text-xs space-y-2">
                            <div class="flex items-center justify-between gap-1 text-[11px] text-slate-400">
                                <span>{{ $item['created_at'] }}</span>
                                <span class="px-1.5 py-0.5 rounded {{ $item['thinking'] ? 'bg-purple-900/60 text-purple-300' : 'bg-slate-800 text-slate-400' }}">
                                    {{ $item['thinking'] ? 'Thinking ON' : 'Thinking OFF' }}
                                </span>
                            </div>
                            <div class="font-medium text-slate-200 line-clamp-2 italic">
                                "{{ Str::limit($item['prompt'], 80) }}"
                            </div>
                            <div class="flex items-center justify-between text-[11px] text-slate-400 pt-1 border-t border-slate-800">
                                <span>Durasi: <strong class="text-slate-200 font-mono">{{ $item['duration_ms'] }} ms</strong></span>
                                <span>Total: <strong class="text-emerald-400 font-mono">{{ $item['usage']['totalTokenCount'] }}</strong> token</span>
                            </div>
                        </div>
                    @empty
                        <div class="py-8 text-center text-slate-500 text-xs">
                            Belum ada riwayat percobaan pada sesi ini.
                        </div>
                    @endforelse
                </div>
            </div>
        </div>
    </div>
</body>
</html>

