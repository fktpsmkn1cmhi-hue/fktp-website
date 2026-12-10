<?php

namespace App\Console\Commands;

use App\Models\Berita;
use App\Models\DokumentasiKegiatan;
use App\Models\Kegiatan;
use App\Models\LaporanKegiatan;
use App\Models\LiburKas;
use App\Models\MateriKegiatan;
use App\Models\NotulensiRapat;
use App\Models\PemasukanKas;
use App\Models\PendaftaranCalonAnggota;
use App\Models\PengeluaranKas;
use App\Models\TemplateLaporan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Console\Command;

class PurgeExpiredTrash extends Command
{
    protected $signature = 'trash:purge-expired {--user= : Hanya bersihkan sampah milik user ID tertentu}';

    protected $description = 'Menghapus permanen item di Baru Dihapus yang sudah melewati 30 hari.';

    public function handle(): int
    {
        $cutoff = Carbon::now()->subDays(30);
        $userId = $this->option('user') ? (int) $this->option('user') : null;

        $models = [
            LaporanKegiatan::class,
            TemplateLaporan::class,
            MateriKegiatan::class,
            DokumentasiKegiatan::class,
            Berita::class,
            PendaftaranCalonAnggota::class,
            Kegiatan::class,
            NotulensiRapat::class,
            PemasukanKas::class,
            PengeluaranKas::class,
            LiburKas::class,
            User::class,
        ];

        $deleted = 0;

        foreach ($models as $modelClass) {
            $query = $userId
                ? $modelClass::ownedTrash($userId)
                : $modelClass::onlyTrashed();

            $items = $query->where('deleted_at', '<=', $cutoff)->get();
            foreach ($items as $item) {
                $item->forceDelete();
                $deleted++;
            }
        }

        $this->info("Selesai membersihkan {$deleted} item sampah yang lebih dari 30 hari.");

        return self::SUCCESS;
    }
}
