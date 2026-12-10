<?php

namespace App\Console\Commands;

use App\Models\Portofolio;
use App\Services\PortfolioWatermarkService;
use Illuminate\Console\Command;

class GeneratePortfolioWatermarks extends Command
{
    protected $signature = 'portofolio:watermark {--force : Proses ulang semua portofolio meskipun sudah berstatus ready}';

    protected $description = 'Membuat versi gambar ber-watermark logo FKTP untuk seluruh portofolio lama tanpa menghapus berkas asli.';

    public function handle(PortfolioWatermarkService $service): int
    {
        $query = Portofolio::query();
        if (! $this->option('force')) {
            $query->where(function ($q) {
                $q->whereNull('watermark_status')
                    ->orWhere('watermark_status', '!=', 'ready');
            });
        }

        $items = $query->get();
        if ($items->isEmpty()) {
            $this->info('Semua portofolio sudah memiliki versi ber-watermark.');

            return self::SUCCESS;
        }

        $ok = 0;
        $fail = 0;

        foreach ($items as $portofolio) {
            $this->line("Memproses #{$portofolio->id} — {$portofolio->judul}...");
            if ($service->process($portofolio)) {
                $ok++;
            } else {
                $fail++;
                $this->error("  Gagal: {$portofolio->watermark_error}");
            }
        }

        $this->info("Selesai. Berhasil: {$ok}, Gagal: {$fail}.");

        return $fail > 0 ? self::FAILURE : self::SUCCESS;
    }
}
