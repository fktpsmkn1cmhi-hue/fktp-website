<?php

namespace App\Http\Controllers\Dashboard;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\KekuranganKas;
use App\Models\LiburKas;
use App\Models\PemasukanKas;
use App\Models\PembayaranKas;
use App\Models\PengaturanKas;
use App\Models\PengeluaranKas;
use App\Models\PeriodeKas;
use App\Models\RiwayatPerubahan;
use App\Models\User;
use Barryvdh\DomPDF\Facade\Pdf;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

class KeuanganDashboardController extends Controller
{
    public const SUMBER_MANUAL = ['Pembina/Alumni', 'Sekolah', 'Lainnya'];

    public const KATEGORI_PENGELUARAN = ['Operasional', 'Konsumsi', 'Perlengkapan', 'Kegiatan', 'Lainnya'];

    private function ensureBendahara(Request $request): void
    {
        if (! $request->user()?->isBendahara()) {
            abort(403, 'Hanya Bendahara dan Admin yang berwenang mengelola data keuangan dan kas.');
        }
    }

    private function ensurePengurusOrPembina(Request $request): void
    {
        if (! $request->user()?->isPengurusOrPembina()) {
            abort(403, 'Akses laporan keuangan hanya untuk Pengurus dan Pembina.');
        }
    }

    private function activeMembersQuery(): Builder
    {
        return User::query()
            ->whereIn('role', [Role::Anggota->value, Role::Pengurus->value, Role::Admin->value])
            ->whereHas('anggotaProfile', function ($q) {
                $q->where(function ($s) {
                    $s->whereNull('status')->orWhere('status', '!=', 'lengser');
                });
            })
            ->with(['anggotaProfile']);
    }

    /**
     * Normalisasi tanggal apa pun (termasuk hari kumpul fleksibel) ke hari Sabtu pada minggu yang sama.
     */
    private function normalizeToWeekSaturday(Carbon $date): Carbon
    {
        $copy = $date->copy()->startOfDay();
        if ($copy->isSaturday()) {
            return $copy;
        }

        return $copy->next(Carbon::SATURDAY);
    }

    private function currentSaturday(): Carbon
    {
        return $this->normalizeToWeekSaturday(Carbon::today());
    }

    /**
     * Minggu pertama anggota wajib membayar kas = Sabtu pada minggu tanggal masuknya.
     * Contoh: jika baru masuk 10 Januari, maka mulai ditagih dari minggu 10 Januari ke depan.
     */
    private function memberStartSaturday(User $member): Carbon
    {
        $joined = $member->created_at ? $member->created_at->copy() : Carbon::today();

        return $this->normalizeToWeekSaturday($joined);
    }

    /**
     * Format label minggu sesuai aturan tampilan (tanpa kata "periode"):
     * - Minggu berjalan: "Minggu ini"
     * - Minggu sesudahnya: "Minggu selanjutnya"
     * - Minggu lain: "Minggu Sabtu, 12 Des 2026"
     */
    private function formatMingguLabel(Carbon $sabtu): string
    {
        $current = $this->currentSaturday();
        $next = $current->copy()->addWeek();

        if ($sabtu->isSameDay($current)) {
            return 'Minggu ini';
        }

        if ($sabtu->isSameDay($next)) {
            return 'Minggu selanjutnya';
        }

        return 'Minggu Sabtu, '.$this->formatTanggalPendek($sabtu, true);
    }

    private function formatTanggalPendek(Carbon $date, bool $withYear = true): string
    {
        $bulan = [
            1 => 'Jan', 2 => 'Feb', 3 => 'Mar', 4 => 'Apr',
            5 => 'Mei', 6 => 'Jun', 7 => 'Jul', 8 => 'Agu',
            9 => 'Sep', 10 => 'Okt', 11 => 'Nov', 12 => 'Des',
        ];
        $m = $bulan[(int) $date->format('n')] ?? $date->format('M');

        return $withYear
            ? $date->format('j').' '.$m.' '.$date->format('Y')
            : $date->format('j').' '.$m;
    }

    private function formatStatusLabel(string $status, int $kekuranganDibawa = 0): string
    {
        return match ($status) {
            'lunas' => 'LUNAS',
            'lunas_kurang' => 'LUNAS, KURANG Rp '.number_format($kekuranganDibawa, 0, ',', '.'),
            'sebagian' => 'SEBAGIAN',
            'libur' => 'LIBUR',
            default => 'BELUM',
        };
    }

    private function findOrCreateMinggu(Carbon $date, int $nominal): PeriodeKas
    {
        $sat = $this->normalizeToWeekSaturday($date);
        $existing = PeriodeKas::where('tipe', 'mingguan')
            ->whereDate('tanggal_mulai', $sat->toDateString())
            ->first();

        if ($existing) {
            return $existing;
        }

        return PeriodeKas::create([
            'tipe' => 'mingguan',
            'tanggal_mulai' => $sat->toDateString(),
            'tanggal_selesai' => $sat->toDateString(),
            'nama' => 'Minggu Sabtu, '.$this->formatTanggalPendek($sat, true),
            'nominal_standar' => $nominal,
        ]);
    }

    private function ensureDefaultMinggu(PengaturanKas $setting): void
    {
        $thisSaturday = $this->currentSaturday();
        $earliestJoin = $this->activeMembersQuery()->min('created_at');
        $startSat = $thisSaturday->copy()->subWeeks(3);

        if ($earliestJoin) {
            $joinSat = $this->normalizeToWeekSaturday(Carbon::parse($earliestJoin));
            $minAllowed = $thisSaturday->copy()->subWeeks(52);
            if ($joinSat->lt($startSat)) {
                $startSat = $joinSat->lt($minAllowed) ? $minAllowed : $joinSat;
            }
        }

        $endSat = $thisSaturday->copy()->addWeeks(6);
        $cursor = $startSat->copy();
        while ($cursor->lte($endSat)) {
            $this->findOrCreateMinggu($cursor, $setting->nominal_standar);
            $cursor->addWeek();
        }
    }

    private function resolveCurrentMinggu(PengaturanKas $setting, ?int $requestedId = null): PeriodeKas
    {
        $this->ensureDefaultMinggu($setting);

        if ($requestedId) {
            $found = PeriodeKas::find($requestedId);
            if ($found) {
                return $found;
            }
        }

        $currentSat = $this->currentSaturday()->toDateString();

        return PeriodeKas::where('tipe', 'mingguan')
            ->whereDate('tanggal_mulai', $currentSat)
            ->first()
            ?? PeriodeKas::where('tipe', 'mingguan')->latest('tanggal_mulai')->firstOrFail();
    }

    /**
     * @return Collection<string, LiburKas>
     */
    private function activeHolidaysByDate(): Collection
    {
        return LiburKas::with('pembuat:id,name')
            ->orderBy('tanggal')
            ->get()
            ->keyBy(fn (LiburKas $l) => $l->tanggal->toDateString());
    }

    private function nextActiveMingguAfter(PeriodeKas $from, PengaturanKas $setting, ?Collection $holidaysByDate = null): PeriodeKas
    {
        $holidays = $holidaysByDate ?? $this->activeHolidaysByDate();
        $cursor = $from->tanggal_mulai->copy()->addWeek();

        for ($i = 0; $i < 104; $i++) {
            $sat = $this->normalizeToWeekSaturday($cursor);
            if (! $holidays->has($sat->toDateString())) {
                return $this->findOrCreateMinggu($sat, $setting->nominal_standar);
            }
            $cursor->addWeek();
        }

        return $this->findOrCreateMinggu($cursor, $setting->nominal_standar);
    }

    /**
     * Pindahkan kekurangan terbawa yang mengarah ke minggu libur agar otomatis menuju minggu aktif selanjutnya.
     */
    private function rerouteShortfallsOffHolidays(PengaturanKas $setting): void
    {
        $holidays = $this->activeHolidaysByDate();
        if ($holidays->isEmpty()) {
            return;
        }

        $terbawa = KekuranganKas::with('periodeTujuan')
            ->where('status', 'terbawa')
            ->get();

        foreach ($terbawa as $k) {
            if (! $k->periodeTujuan) {
                continue;
            }
            if ($holidays->has($k->periodeTujuan->tanggal_mulai->toDateString())) {
                $nextActive = $this->nextActiveMingguAfter($k->periodeTujuan, $setting, $holidays);
                $k->update(['periode_tujuan_id' => $nextActive->id]);
            }
        }
    }

    private function syncKasPemasukan(PeriodeKas $minggu, ?User $actor = null): void
    {
        // Pemasukan otomatis HANYA mencatat uang yang benar-benar dibayar, bukan kekurangan yang belum dibayar
        $total = (int) PembayaranKas::where('periode_kas_id', $minggu->id)->sum('nominal_bayar');

        if ($total <= 0) {
            PemasukanKas::where('periode_kas_id', $minggu->id)
                ->where('is_otomatis', true)
                ->forceDelete();

            return;
        }

        PemasukanKas::withTrashed()->updateOrCreate(
            ['periode_kas_id' => $minggu->id],
            [
                'sumber' => 'Kas Anggota',
                'nominal' => $total,
                'tanggal' => $minggu->tanggal_mulai->toDateString(),
                'catatan' => 'Otomatis dari ceklis '.$this->formatMingguLabel($minggu->tanggal_mulai),
                'is_otomatis' => true,
                'dicatat_oleh' => $actor?->id,
                'deleted_at' => null,
                'deleted_by' => null,
            ]
        );
    }

    /**
     * Terapkan pembayaran 1 anggota pada 1 minggu dengan urutan pelunasan:
     * 1) Kekurangan lama terbawa dulu
     * 2) Tagihan minggu ini
     * 3) Sisa kurang mengikuti pilihan: 'sebagian' (default) atau 'lunas_kurang' (kekurangan dibawa).
     *
     * @return array<string, mixed> Snapshot sebelum diubah untuk fitur Batalkan (undo)
     */
    private function applyMemberPayment(
        User $member,
        PeriodeKas $minggu,
        int $nominalBayar,
        string $modeKurang,
        ?int $customBaseTagihan,
        User $actor,
        PengaturanKas $setting,
        ?string $catatan = null
    ): array {
        $existingPay = PembayaranKas::where('periode_kas_id', $minggu->id)
            ->where('user_id', $member->id)
            ->first();

        $existingOriginShortfall = KekuranganKas::where('user_id', $member->id)
            ->where('periode_asal_id', $minggu->id)
            ->first();

        $existingTargetShortfalls = KekuranganKas::where('user_id', $member->id)
            ->where(function ($q) use ($minggu) {
                $q->where('periode_tujuan_id', $minggu->id)
                    ->orWhere('terlunasi_pada_periode_id', $minggu->id);
            })
            ->get();

        $snapshot = [
            'user_id' => $member->id,
            'periode_kas_id' => $minggu->id,
            'payment_before' => $existingPay ? $existingPay->only([
                'nominal_bayar', 'nominal_tagihan', 'kekurangan_dibawa', 'lunas_dengan_kekurangan', 'status', 'tanggal_bayar', 'catatan',
            ]) : null,
            'origin_shortfall_before' => $existingOriginShortfall ? $existingOriginShortfall->only([
                'periode_tujuan_id', 'jumlah', 'jumlah_terbayar', 'status', 'terlunasi_pada_periode_id',
            ]) : null,
            'target_shortfalls_before' => $existingTargetShortfalls->map(fn (KekuranganKas $k) => [
                'id' => $k->id,
                'jumlah_terbayar' => $k->jumlah_terbayar,
                'status' => $k->status,
                'terlunasi_pada_periode_id' => $k->terlunasi_pada_periode_id,
            ])->all(),
        ];

        // 1. Reset status pelunasan kekurangan yang sebelumnya ditandai lunas pada minggu ini (idempoten)
        KekuranganKas::where('user_id', $member->id)
            ->where('terlunasi_pada_periode_id', $minggu->id)
            ->update([
                'status' => 'terbawa',
                'jumlah_terbayar' => 0,
                'terlunasi_pada_periode_id' => null,
                'terlunasi_at' => null,
            ]);

        // 2. Hapus/batalkan kekurangan lama yang berasal dari minggu ini sebelum dihitung ulang
        if ($existingOriginShortfall) {
            $existingOriginShortfall->delete();
        }

        // Ambil kekurangan terbawa yang mengarah ke minggu ini
        $carriedShortfalls = KekuranganKas::where('user_id', $member->id)
            ->where('status', 'terbawa')
            ->where('periode_tujuan_id', $minggu->id)
            ->orderBy('id')
            ->get();

        $baseTagihan = $customBaseTagihan ?? $minggu->nominal_standar;
        $carriedTotal = (int) $carriedShortfalls->sum('jumlah');
        $totalTagihan = $baseTagihan + $carriedTotal;

        // Jika nominal 0 (membatalkan ceklis)
        if ($nominalBayar <= 0) {
            foreach ($carriedShortfalls as $k) {
                $k->update(['jumlah_terbayar' => 0, 'status' => 'terbawa', 'terlunasi_pada_periode_id' => null, 'terlunasi_at' => null]);
            }

            PembayaranKas::updateOrCreate(
                ['periode_kas_id' => $minggu->id, 'user_id' => $member->id],
                [
                    'nominal_bayar' => 0,
                    'nominal_tagihan' => $totalTagihan,
                    'kekurangan_dibawa' => 0,
                    'lunas_dengan_kekurangan' => false,
                    'status' => 'belum',
                    'tanggal_bayar' => null,
                    'catatan' => $catatan,
                    'dicatat_oleh' => $actor->id,
                ]
            );

            return $snapshot;
        }

        // 3. Alokasi pembayaran: lunasi kekurangan lama lebih dulu, lalu tagihan minggu ini
        $remaining = $nominalBayar;
        foreach ($carriedShortfalls as $k) {
            $need = (int) $k->jumlah;
            if ($remaining >= $need) {
                $k->update([
                    'jumlah_terbayar' => $need,
                    'status' => 'terlunasi',
                    'terlunasi_pada_periode_id' => $minggu->id,
                    'terlunasi_at' => now(),
                ]);
                $remaining -= $need;
            } elseif ($remaining > 0) {
                $k->update([
                    'jumlah_terbayar' => $remaining,
                    'status' => 'terbawa',
                ]);
                $remaining = 0;
            } else {
                $k->update([
                    'jumlah_terbayar' => 0,
                    'status' => 'terbawa',
                ]);
            }
        }

        $shortfall = max(0, $totalTagihan - $nominalBayar);

        if ($shortfall === 0) {
            $status = 'lunas';
            $kekuranganDibawa = 0;
            $lunasDenganKurang = false;
        } elseif ($modeKurang === 'lunas_kurang') {
            $status = 'lunas_kurang';
            $kekuranganDibawa = $shortfall;
            $lunasDenganKurang = true;

            // Tutup kekurangan lama yang mungkin terbayar sebagian agar tidak berlipat ganda,
            // karena seluruh sisa ($shortfall) kini dibawa tunggal sebagai kekurangan dari minggu ini.
            foreach ($carriedShortfalls as $k) {
                if ($k->status === 'terbawa') {
                    $k->update([
                        'status' => 'terlunasi',
                        'terlunasi_pada_periode_id' => $minggu->id,
                        'terlunasi_at' => now(),
                    ]);
                }
            }
        } else {
            $status = 'sebagian';
            $kekuranganDibawa = 0;
            $lunasDenganKurang = false;
        }

        $payment = PembayaranKas::updateOrCreate(
            ['periode_kas_id' => $minggu->id, 'user_id' => $member->id],
            [
                'nominal_bayar' => $nominalBayar,
                'nominal_tagihan' => $totalTagihan,
                'kekurangan_dibawa' => $kekuranganDibawa,
                'lunas_dengan_kekurangan' => $lunasDenganKurang,
                'status' => $status,
                'tanggal_bayar' => now()->toDateString(),
                'catatan' => $catatan,
                'dicatat_oleh' => $actor->id,
            ]
        );

        if ($lunasDenganKurang && $kekuranganDibawa > 0) {
            $nextActive = $this->nextActiveMingguAfter($minggu, $setting);
            KekuranganKas::updateOrCreate(
                [
                    'user_id' => $member->id,
                    'periode_asal_id' => $minggu->id,
                ],
                [
                    'periode_tujuan_id' => $nextActive->id,
                    'pembayaran_asal_id' => $payment->id,
                    'jumlah' => $kekuranganDibawa,
                    'jumlah_terbayar' => 0,
                    'status' => 'terbawa',
                    'terlunasi_pada_periode_id' => null,
                    'terlunasi_at' => null,
                    'dibuat_oleh' => $actor->id,
                ]
            );
        }

        return $snapshot;
    }

    public function index(Request $request): Response
    {
        $user = $request->user();
        $userRole = is_string($user->role) ? $user->role : $user->role->value;
        $canManage = $user->isBendahara();
        $isPengurusOrPembina = $user->isPengurusOrPembina();

        if (! $isPengurusOrPembina && $userRole !== Role::Anggota->value) {
            abort(403, 'Anda tidak memiliki akses ke halaman keuangan.');
        }

        $setting = PengaturanKas::current();
        $selectedMinggu = $this->resolveCurrentMinggu($setting, $request->integer('minggu_id') ?: ($request->integer('periode_id') ?: null));
        $this->rerouteShortfallsOffHolidays($setting);
        $holidaysByDate = $this->activeHolidaysByDate();

        $allMingguModels = PeriodeKas::where('tipe', 'mingguan')
            ->orderByDesc('tanggal_mulai')
            ->take(60)
            ->get();

        $mingguList = $allMingguModels->map(function (PeriodeKas $p) use ($holidaysByDate): array {
            $dateStr = $p->tanggal_mulai->toDateString();
            $holiday = $holidaysByDate->get($dateStr);

            return [
                'id' => $p->id,
                'nama' => $this->formatMingguLabel($p->tanggal_mulai),
                'tanggal_pendek' => $this->formatTanggalPendek($p->tanggal_mulai, true),
                'tanggal_mulai' => $dateStr,
                'nominal_standar' => $p->nominal_standar,
                'is_libur' => $holiday !== null,
                'libur_alasan' => $holiday?->alasan,
            ];
        })->values();

        // 1. SELAIN BENDAHARA (termasuk Ketua, Wakil, Sekretaris, Pengurus lain, Pembina, dan Anggota):
        // HANYA boleh melihat status kas dirinya sendiri (belum/sudah bayar & riwayat bayar kas miliknya saja)!
        if (! $canManage) {
            $myPayments = PembayaranKas::where('user_id', $user->id)
                ->get()
                ->keyBy('periode_kas_id');

            $myShortfalls = KekuranganKas::with('periodeAsal')
                ->where('user_id', $user->id)
                ->where('status', 'terbawa')
                ->get()
                ->groupBy('periode_tujuan_id');

            $today = Carbon::today();
            $currentSat = $this->currentSaturday();
            $memberStartSat = $this->memberStartSaturday($user);

            // Hanya tampilkan minggu mulai dari minggu anggota masuk (tidak menagih minggu sebelum bergabung)
            $eligibleUserMinggu = $allMingguModels->filter(function (PeriodeKas $p) use ($memberStartSat, $currentSat, $myPayments): bool {
                if ($p->tanggal_mulai->lt($memberStartSat)) {
                    return false;
                }

                return $p->tanggal_mulai->lte($currentSat) || $myPayments->has($p->id);
            });

            $myHistory = $eligibleUserMinggu->map(function (PeriodeKas $p) use ($myPayments, $myShortfalls, $holidaysByDate, $today): array {
                $dateStr = $p->tanggal_mulai->toDateString();
                $holiday = $holidaysByDate->get($dateStr);
                if ($holiday) {
                    return [
                        'minggu_id' => $p->id,
                        'minggu_nama' => $this->formatMingguLabel($p->tanggal_mulai),
                        'tanggal_mulai' => $dateStr,
                        'nominal_tagihan' => 0,
                        'kekurangan_terbawa' => 0,
                        'nominal_bayar' => 0,
                        'sisa' => 0,
                        'status' => 'libur',
                        'status_label' => 'LIBUR',
                        'libur_alasan' => $holiday->alasan,
                        'tanggal_bayar' => null,
                        'sudah_lewat' => false,
                    ];
                }

                $pay = $myPayments->get($p->id);
                $carried = (int) ($myShortfalls->get($p->id) ?? collect())->sum(fn (KekuranganKas $k) => $k->sisa());
                $tagihan = $pay?->nominal_tagihan ?? ($p->nominal_standar + $carried);
                $bayar = $pay?->nominal_bayar ?? 0;
                $status = $pay?->status ?? 'belum';
                $kekuranganDibawa = (int) ($pay?->kekurangan_dibawa ?? 0);
                $sisa = $status === 'lunas' || $status === 'lunas_kurang' ? 0 : max(0, $tagihan - $bayar);

                return [
                    'minggu_id' => $p->id,
                    'minggu_nama' => $this->formatMingguLabel($p->tanggal_mulai),
                    'tanggal_mulai' => $dateStr,
                    'nominal_tagihan' => $tagihan,
                    'kekurangan_terbawa' => $carried,
                    'nominal_bayar' => $bayar,
                    'sisa' => $sisa,
                    'status' => $status,
                    'status_label' => $this->formatStatusLabel($status, $kekuranganDibawa),
                    'libur_alasan' => null,
                    'tanggal_bayar' => $pay?->tanggal_bayar?->format('d/m/Y'),
                    'sudah_lewat' => $p->tanggal_selesai->lte($today),
                ];
            })->values();

            return Inertia::render('Dashboard/Keuangan/Index', [
                'mode' => 'anggota',
                'canManage' => false,
                'pengaturan' => [
                    'nominal_standar' => $setting->nominal_standar,
                    'hari_rutin' => $setting->hari_rutin,
                ],
                'myKas' => [
                    'total_dibayar' => (int) $myHistory->sum('nominal_bayar'),
                    'total_tunggakan' => (int) $myHistory->where('sudah_lewat', true)->where('status', '!=', 'libur')->sum('sisa'),
                    'riwayat' => $myHistory,
                ],
            ]);
        }

        // 2. PENGURUS, PEMBINA, BENDAHARA, ADMIN
        $activeMembers = $this->activeMembersQuery()->orderBy('name')->get();
        $selectedHoliday = $holidaysByDate->get($selectedMinggu->tanggal_mulai->toDateString());
        $isSelectedLibur = $selectedHoliday !== null;

        $paymentsCurrent = PembayaranKas::where('periode_kas_id', $selectedMinggu->id)->get()->keyBy('user_id');

        // Ambil "Terbayar sampai <tanggal>" untuk tiap anggota (minggu terakhir berstatus lunas / lunas_kurang)
        $latestPaidDates = PembayaranKas::query()
            ->join('periode_kas', 'periode_kas.id', '=', 'pembayaran_kas.periode_kas_id')
            ->whereIn('pembayaran_kas.status', ['lunas', 'lunas_kurang'])
            ->select('pembayaran_kas.user_id', DB::raw('MAX(periode_kas.tanggal_mulai) as max_tgl'))
            ->groupBy('pembayaran_kas.user_id')
            ->pluck('max_tgl', 'user_id');

        // Kekurangan terbawa yang mengarah ke minggu yang sedang dibuka
        $shortfallsForSelected = KekuranganKas::with('periodeAsal')
            ->where('status', 'terbawa')
            ->where('periode_tujuan_id', $selectedMinggu->id)
            ->get()
            ->groupBy('user_id');

        // Semua kekurangan aktif per anggota (untuk pratinjau bayar beberapa minggu & laporan)
        $allActiveShortfalls = KekuranganKas::with('periodeAsal')
            ->where('status', 'terbawa')
            ->get()
            ->groupBy('user_id');

        // Semua pembayaran aktif untuk menghitung daftar minggu belum lunas per anggota (pratinjau Bayar Beberapa Minggu)
        $allPaidMapByUser = PembayaranKas::with('periode')
            ->whereIn('user_id', $activeMembers->pluck('id'))
            ->get()
            ->groupBy('user_id');

        // Hanya tampilkan anggota yang sudah bergabung pada minggu yang dipilih
        $eligibleChecklistMembers = $activeMembers->filter(
            fn (User $m) => $this->memberStartSaturday($m)->lte($selectedMinggu->tanggal_mulai)
        )->values();

        $checklist = $eligibleChecklistMembers->map(function (User $m) use (
            $paymentsCurrent,
            $selectedMinggu,
            $isSelectedLibur,
            $selectedHoliday,
            $shortfallsForSelected,
            $latestPaidDates
        ): array {
            $profile = $m->anggotaProfile;
            $terbayarMax = $latestPaidDates->get($m->id);
            $terbayarSampai = $terbayarMax
                ? 'Terbayar sampai '.$this->formatTanggalPendek(Carbon::parse($terbayarMax), true)
                : null;

            if ($isSelectedLibur) {
                return [
                    'user_id' => $m->id,
                    'name' => $m->name,
                    'kelas' => $profile?->formatted_kelas ?? '-',
                    'jurusan' => $profile?->jurusan ?? '-',
                    'divisi' => $profile?->divisi ?? '',
                    'angkatan' => $profile?->formatted_angkatan ?? '-',
                    'angkatan_sekolah' => $profile?->angkatan_sekolah ?? 51,
                    'nominal_standar_minggu' => 0,
                    'kekurangan_terbawa' => 0,
                    'kekurangan_detail' => [],
                    'nominal_tagihan' => 0,
                    'nominal_bayar' => 0,
                    'kekurangan_dibawa' => 0,
                    'sisa' => 0,
                    'status' => 'libur',
                    'status_label' => 'LIBUR',
                    'libur_alasan' => $selectedHoliday->alasan,
                    'terbayar_sampai' => $terbayarSampai,
                    'tanggal_bayar' => null,
                    'catatan' => '',
                ];
            }

            $pay = $paymentsCurrent->get($m->id);
            $carriedList = $shortfallsForSelected->get($m->id) ?? collect();
            $carriedTotal = (int) $carriedList->sum(fn (KekuranganKas $k) => $k->sisa());
            $carriedDetail = $carriedList->map(fn (KekuranganKas $k) => [
                'id' => $k->id,
                'jumlah' => $k->sisa(),
                'asal_label' => $k->periodeAsal ? $this->formatTanggalPendek($k->periodeAsal->tanggal_mulai, false) : '-',
            ])->values()->all();

            $baseTagihan = $selectedMinggu->nominal_standar;
            $totalTagihan = $baseTagihan + $carriedTotal;
            $bayar = (int) ($pay?->nominal_bayar ?? 0);
            $status = $pay?->status ?? 'belum';
            if ($status === 'dispensasi') {
                $status = $bayar >= $totalTagihan ? 'lunas' : ($bayar > 0 ? 'sebagian' : 'belum');
            }
            $kekuranganDibawa = (int) ($pay?->kekurangan_dibawa ?? 0);
            $sisa = ($status === 'lunas' || $status === 'lunas_kurang') ? 0 : max(0, $totalTagihan - $bayar);

            return [
                'user_id' => $m->id,
                'name' => $m->name,
                'kelas' => $profile?->formatted_kelas ?? '-',
                'jurusan' => $profile?->jurusan ?? '-',
                'divisi' => $profile?->divisi ?? '',
                'angkatan' => $profile?->formatted_angkatan ?? '-',
                'angkatan_sekolah' => $profile?->angkatan_sekolah ?? 51,
                'nominal_standar_minggu' => $baseTagihan,
                'kekurangan_terbawa' => $carriedTotal,
                'kekurangan_detail' => $carriedDetail,
                'nominal_tagihan' => $totalTagihan,
                'nominal_bayar' => $bayar,
                'kekurangan_dibawa' => $kekuranganDibawa,
                'sisa' => $sisa,
                'status' => $status,
                'status_label' => $this->formatStatusLabel($status, $kekuranganDibawa),
                'libur_alasan' => null,
                'terbayar_sampai' => $terbayarSampai,
                'tanggal_bayar' => $pay?->tanggal_bayar?->format('Y-m-d'),
                'catatan' => $pay?->catatan ?? '',
            ];
        })->values();

        // Hitungan HANYA untuk minggu yang dibuka (libur = 0 tagihan, tidak dihitung tunggakan)
        $totalWajibCount = $isSelectedLibur ? 0 : $checklist->count();
        $sudahBayarCount = $isSelectedLibur ? 0 : $checklist->whereIn('status', ['lunas', 'lunas_kurang'])->count();
        $sebagianCount = $isSelectedLibur ? 0 : $checklist->where('status', 'sebagian')->count();
        $belumBayarCount = $isSelectedLibur ? 0 : $checklist->where('status', 'belum')->count();
        $terkumpulMinggu = (int) $checklist->sum('nominal_bayar');
        $belumTerkumpulMinggu = $isSelectedLibur ? 0 : (int) $checklist->sum('sisa');
        $totalKekuranganTerbawa = $isSelectedLibur ? 0 : (int) $checklist->sum('kekurangan_terbawa');
        $persentaseBayar = $totalWajibCount > 0 ? round(($sudahBayarCount / $totalWajibCount) * 100) : 0;

        $totalPemasukanAll = (int) PemasukanKas::sum('nominal');
        $totalPengeluaranAll = (int) PengeluaranKas::sum('nominal');
        $saldoKasAll = $totalPemasukanAll - $totalPengeluaranAll;

        // Rekap matriks 6 minggu terakhir (ascending)
        $rekapMinggu = PeriodeKas::where('tipe', 'mingguan')
            ->orderByDesc('tanggal_mulai')
            ->take(6)
            ->get()
            ->sortBy('tanggal_mulai')
            ->values();

        $allRekapPayments = PembayaranKas::whereIn('periode_kas_id', $rekapMinggu->pluck('id'))
            ->get()
            ->groupBy('user_id');

        $today = Carbon::today();
        $rekapMatrix = $activeMembers->map(function (User $m) use ($rekapMinggu, $allRekapPayments, $allActiveShortfalls, $holidaysByDate, $today): array {
            $userPays = ($allRekapPayments->get($m->id) ?? collect())->keyBy('periode_kas_id');
            $userShortfalls = $allActiveShortfalls->get($m->id) ?? collect();
            $kekuranganTerbawaTotal = (int) $userShortfalls->sum(fn (KekuranganKas $k) => $k->sisa());

            $cells = [];
            $totalBayar = 0;
            $tunggakanMinggu = 0;
            $lamaMenunggak = 0;
            $memberStartSat = $this->memberStartSaturday($m);

            foreach ($rekapMinggu as $rp) {
                if ($rp->tanggal_mulai->lt($memberStartSat)) {
                    $cells[$rp->id] = [
                        'status' => 'belum_gabung',
                        'status_label' => 'Belum Gabung',
                        'nominal_bayar' => 0,
                        'kekurangan_dibawa' => 0,
                        'sisa' => 0,
                    ];

                    continue;
                }

                $dateStr = $rp->tanggal_mulai->toDateString();
                $holiday = $holidaysByDate->get($dateStr);

                if ($holiday) {
                    $cells[$rp->id] = [
                        'status' => 'libur',
                        'status_label' => 'LIBUR',
                        'nominal_bayar' => 0,
                        'kekurangan_dibawa' => 0,
                        'sisa' => 0,
                    ];

                    continue;
                }

                $pay = $userPays->get($rp->id);
                $bayar = (int) ($pay?->nominal_bayar ?? 0);
                $status = $pay?->status ?? 'belum';
                if ($status === 'dispensasi') {
                    $status = $bayar >= $rp->nominal_standar ? 'lunas' : ($bayar > 0 ? 'sebagian' : 'belum');
                }
                $kekuranganDibawa = (int) ($pay?->kekurangan_dibawa ?? 0);
                $sisa = ($status === 'lunas' || $status === 'lunas_kurang') ? 0 : max(0, $rp->nominal_standar - $bayar);

                $totalBayar += $bayar;
                if ($rp->tanggal_selesai->lte($today) && $sisa > 0) {
                    $tunggakanMinggu += $sisa;
                    $lamaMenunggak++;
                }

                $cells[$rp->id] = [
                    'status' => $status,
                    'status_label' => $this->formatStatusLabel($status, $kekuranganDibawa),
                    'nominal_bayar' => $bayar,
                    'kekurangan_dibawa' => $kekuranganDibawa,
                    'sisa' => $sisa,
                ];
            }

            $totalHarusDibayar = $tunggakanMinggu + $kekuranganTerbawaTotal;

            return [
                'user_id' => $m->id,
                'name' => $m->name,
                'kelas' => $m->anggotaProfile?->formatted_kelas ?? '-',
                'angkatan' => $m->anggotaProfile?->formatted_angkatan ?? '-',
                'cells' => $cells,
                'total_bayar' => $totalBayar,
                'kekurangan_terbawa' => $kekuranganTerbawaTotal,
                'total_tunggakan' => $totalHarusDibayar,
                'lama_menunggak' => $lamaMenunggak,
            ];
        })->values();

        // Daftar Libur Kas (untuk manajemen Bendahara & Admin)
        $currentSat = $this->currentSaturday();
        $liburList = LiburKas::with('pembuat:id,name')
            ->orderByDesc('tanggal')
            ->get()
            ->map(fn (LiburKas $l) => [
                'id' => $l->id,
                'tanggal' => $l->tanggal->format('Y-m-d'),
                'tanggal_label' => 'Minggu Sabtu, '.$this->formatTanggalPendek($l->tanggal, true),
                'alasan' => $l->alasan,
                'dibuat_oleh' => $l->pembuat?->name ?? 'Sistem',
                'sedang_berlangsung' => $l->tanggal->isSameDay($currentSat),
            ])->values();

        // Daftar tanggal libur (Y-m-d) untuk pratinjau client-side "Bayar Beberapa Minggu"
        $holidayDates = $holidaysByDate->keys()->values()->all();

        // Daftar tanggal sudah lunas per anggota (Y-m-d) untuk pratinjau client-side "Bayar Beberapa Minggu"
        $paidDatesByUser = [];
        foreach ($activeMembers as $m) {
            $uPays = $allPaidMapByUser->get($m->id) ?? collect();
            $paidDatesByUser[$m->id] = $uPays
                ->whereIn('status', ['lunas', 'lunas_kurang'])
                ->map(fn (PembayaranKas $p) => $p->periode?->tanggal_mulai?->toDateString())
                ->filter()
                ->values()
                ->all();
        }

        $pemasukanList = PemasukanKas::with('pencatat:id,name')
            ->latest('tanggal')
            ->latest('id')
            ->take(50)
            ->get()
            ->map(fn (PemasukanKas $p) => [
                'id' => $p->id,
                'sumber' => $p->sumber,
                'nominal' => $p->nominal,
                'tanggal' => $p->tanggal->format('Y-m-d'),
                'tanggal_label' => $this->formatTanggalPendek($p->tanggal, true),
                'catatan' => $p->catatan ?? '',
                'is_otomatis' => (bool) $p->is_otomatis,
                'has_bukti' => (bool) $p->bukti_path,
                'bukti_url' => $p->bukti_path ? route('dashboard.keuangan.pemasukan.bukti', $p->id) : null,
                'pencatat' => $p->pencatat?->name ?? 'Sistem',
            ])->values();

        $pengeluaranList = PengeluaranKas::with('pencatat:id,name')
            ->latest('tanggal')
            ->latest('id')
            ->take(50)
            ->get()
            ->map(fn (PengeluaranKas $p) => [
                'id' => $p->id,
                'kategori' => $p->kategori,
                'nominal' => $p->nominal,
                'tanggal' => $p->tanggal->format('Y-m-d'),
                'tanggal_label' => $this->formatTanggalPendek($p->tanggal, true),
                'catatan' => $p->catatan ?? '',
                'has_bukti' => (bool) $p->bukti_path,
                'bukti_url' => $p->bukti_path ? route('dashboard.keuangan.pengeluaran.bukti', $p->id) : null,
                'pencatat' => $p->pencatat?->name ?? 'Sistem',
            ])->values();

        $riwayat = RiwayatPerubahan::with('user:id,name')
            ->where('modul', 'keuangan')
            ->latest()
            ->take(20)
            ->get()
            ->map(fn (RiwayatPerubahan $r) => [
                'id' => $r->id,
                'aksi' => $r->aksi,
                'ringkasan' => $r->ringkasan,
                'can_undo' => $canManage && in_array($r->aksi, ['simpan_massal', 'bayar_dimuka'], true) && is_array($r->perubahan) && ! empty($r->perubahan['snapshots']) && empty($r->perubahan['undone']),
                'user_name' => $r->user?->name ?? 'Sistem',
                'created_at' => $r->created_at?->format('d/m/Y H:i'),
            ])->values();

        return Inertia::render('Dashboard/Keuangan/Index', [
            'mode' => $canManage ? 'bendahara' : 'ringkasan',
            'canManage' => $canManage,
            'pengaturan' => [
                'nominal_standar' => $setting->nominal_standar,
                'hari_rutin' => $setting->hari_rutin,
            ],
            'selectedMinggu' => [
                'id' => $selectedMinggu->id,
                'nama' => $this->formatMingguLabel($selectedMinggu->tanggal_mulai),
                'tanggal_pendek' => $this->formatTanggalPendek($selectedMinggu->tanggal_mulai, true),
                'tanggal_mulai' => $selectedMinggu->tanggal_mulai->format('Y-m-d'),
                'nominal_standar' => $selectedMinggu->nominal_standar,
                'is_libur' => $isSelectedLibur,
                'libur_alasan' => $selectedHoliday?->alasan,
            ],
            'mingguList' => $mingguList,
            'holidayDates' => $holidayDates,
            'paidDatesByUser' => $canManage ? $paidDatesByUser : [],
            'liburList' => $liburList,
            'summary' => [
                'total_pemasukan' => $totalPemasukanAll,
                'total_pengeluaran' => $totalPengeluaranAll,
                'saldo_kas' => $saldoKasAll,
                'total_wajib' => $totalWajibCount,
                'sudah_bayar' => $sudahBayarCount,
                'sebagian' => $sebagianCount,
                'belum_bayar' => $belumBayarCount + $sebagianCount,
                'persentase_bayar' => $persentaseBayar,
                'terkumpul_minggu' => $terkumpulMinggu,
                'belum_terkumpul_minggu' => $belumTerkumpulMinggu,
                'total_kekurangan_terbawa' => $totalKekuranganTerbawa,
            ],
            'checklist' => $canManage ? $checklist : [],
            'pemasukanList' => $pemasukanList,
            'sumberOptions' => self::SUMBER_MANUAL,
            'pengeluaranList' => $pengeluaranList,
            'kategoriPengeluaranOptions' => self::KATEGORI_PENGELUARAN,
            'rekapMinggu' => $rekapMinggu->map(fn (PeriodeKas $rp) => [
                'id' => $rp->id,
                'nama' => $this->formatMingguLabel($rp->tanggal_mulai),
                'short' => $this->formatTanggalPendek($rp->tanggal_mulai, false),
                'is_libur' => $holidaysByDate->has($rp->tanggal_mulai->toDateString()),
            ])->values(),
            'rekapMatrix' => $rekapMatrix,
            'riwayat' => $riwayat,
            'liburConflict' => session('libur_conflict'),
        ]);
    }

    public function updateSettings(Request $request): RedirectResponse
    {
        $this->ensureBendahara($request);

        $validated = $request->validate([
            'nominal_standar' => ['required', 'integer', 'min:1', 'max:100000000'],
        ], [
            'nominal_standar.required' => 'Jumlah uang harus lebih dari 0.',
            'nominal_standar.integer' => 'Jumlah uang harus berupa bilangan bulat.',
            'nominal_standar.min' => 'Jumlah uang harus lebih dari 0.',
            'nominal_standar.max' => 'Jumlah uang melebihi batas maksimal Rp 100.000.000.',
        ]);

        $setting = PengaturanKas::current();
        $setting->update([
            'nominal_standar' => (int) $validated['nominal_standar'],
            'periode_tipe' => 'mingguan',
            'updated_by' => $request->user()->id,
        ]);

        // Perbarui nominal standar untuk minggu berjalan dan minggu ke depan yang belum dibayar
        PeriodeKas::where('tipe', 'mingguan')
            ->whereDate('tanggal_mulai', '>=', $this->currentSaturday()->toDateString())
            ->update(['nominal_standar' => (int) $validated['nominal_standar']]);

        $this->ensureDefaultMinggu($setting);

        RiwayatPerubahan::catat(
            'keuangan',
            'PengaturanKas',
            $setting->id,
            'pengaturan',
            'Mengubah nominal kas standar menjadi Rp '.number_format($setting->nominal_standar, 0, ',', '.').' per minggu.',
            $request->user()
        );

        return back()->with('success', 'Pengaturan kas berhasil disimpan.');
    }

    public function bulkSaveKas(Request $request): RedirectResponse
    {
        $this->ensureBendahara($request);

        $validated = $request->validate([
            'periode_kas_id' => ['required', 'integer', 'exists:periode_kas,id'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.user_id' => ['required', 'integer', 'exists:users,id'],
            'items.*.nominal_bayar' => ['required', 'integer', 'min:0', 'max:100000000'],
            'items.*.mode_kurang' => ['nullable', 'string', Rule::in(['sebagian', 'lunas_kurang'])],
            'items.*.catatan' => ['nullable', 'string', 'max:255'],
        ], [
            'items.required' => 'Tidak ada data pembayaran kas yang dikirim.',
            'items.*.nominal_bayar.integer' => 'Jumlah uang harus berupa bilangan bulat.',
            'items.*.nominal_bayar.min' => 'Jumlah uang tidak boleh negatif.',
            'items.*.nominal_bayar.max' => 'Jumlah uang melebihi batas maksimal Rp 100.000.000.',
        ]);

        $minggu = PeriodeKas::findOrFail($validated['periode_kas_id']);
        $holidays = $this->activeHolidaysByDate();
        if ($holidays->has($minggu->tanggal_mulai->toDateString())) {
            return back()->with('error', 'Minggu ini berstatus LIBUR dan tidak dapat dicatat pembayarannya.');
        }

        $setting = PengaturanKas::current();
        $activeMembers = $this->activeMembersQuery()->whereIn('id', collect($validated['items'])->pluck('user_id'))->get()->keyBy('id');

        // Validasi khusus: "lunas_kurang" hanya boleh jika nominal_bayar > 0 dan < total tagihan
        foreach ($validated['items'] as $idx => $item) {
            $modeKurang = $item['mode_kurang'] ?? 'sebagian';
            $bayar = (int) $item['nominal_bayar'];
            $member = $activeMembers->get((int) $item['user_id']);
            if (! $member) {
                continue;
            }
            $carried = (int) KekuranganKas::where('user_id', $member->id)
                ->where('status', 'terbawa')
                ->where('periode_tujuan_id', $minggu->id)
                ->sum('jumlah');
            $totalTagihan = $minggu->nominal_standar + $carried;

            if ($modeKurang === 'lunas_kurang' && ($bayar <= 0 || $bayar >= $totalTagihan)) {
                return back()->withErrors([
                    "items.{$idx}.nominal_bayar" => 'Pilihan "Anggap lunas, kekurangan dibawa" hanya berlaku jika jumlah dibayar lebih dari 0 dan kurang dari tagihan minggu ini.',
                ]);
            }
        }

        DB::transaction(function () use ($request, $minggu, $validated, $activeMembers, $setting): void {
            $snapshots = [];
            $changedCount = 0;

            foreach ($validated['items'] as $item) {
                $member = $activeMembers->get((int) $item['user_id']);
                if (! $member) {
                    continue;
                }

                $modeKurang = $item['mode_kurang'] ?? 'sebagian';
                $catatan = ! empty($item['catatan']) ? strip_tags(trim((string) $item['catatan'])) : null;

                $snapshots[] = $this->applyMemberPayment(
                    $member,
                    $minggu,
                    (int) $item['nominal_bayar'],
                    $modeKurang,
                    null,
                    $request->user(),
                    $setting,
                    $catatan
                );
                $changedCount++;
            }

            $this->syncKasPemasukan($minggu, $request->user());

            RiwayatPerubahan::catat(
                'keuangan',
                'PeriodeKas',
                $minggu->id,
                'simpan_massal',
                "Menyimpan {$changedCount} entri kas untuk ".$this->formatMingguLabel($minggu->tanggal_mulai).'.',
                $request->user(),
                ['snapshots' => $snapshots, 'undone' => false]
            );
        });

        return back()->with('success', 'Data kas '.$this->formatMingguLabel($minggu->tanggal_mulai).' berhasil disimpan.');
    }

    public function bayarDiMuka(Request $request): RedirectResponse
    {
        $this->ensureBendahara($request);

        $validated = $request->validate([
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'jumlah_minggu' => ['required', 'integer', 'min:1', 'max:52'],
            'nominal_per_minggu' => ['required', 'integer', 'min:1', 'max:100000000'],
            'total_dibayar' => ['nullable', 'integer', 'min:1', 'max:100000000'],
            'mode_sisa' => ['nullable', 'string', Rule::in(['sebagian', 'lunas_kurang'])],
            'start_periode_id' => ['nullable', 'integer', 'exists:periode_kas,id'],
        ], [
            'jumlah_minggu.required' => 'Jumlah minggu harus lebih dari 0.',
            'jumlah_minggu.integer' => 'Jumlah minggu harus berupa bilangan bulat.',
            'jumlah_minggu.min' => 'Jumlah minggu harus lebih dari 0.',
            'jumlah_minggu.max' => 'Jumlah minggu maksimal 52.',
            'nominal_per_minggu.required' => 'Jumlah uang harus lebih dari 0.',
            'nominal_per_minggu.integer' => 'Jumlah uang harus berupa bilangan bulat.',
            'nominal_per_minggu.min' => 'Jumlah uang harus lebih dari 0.',
            'nominal_per_minggu.max' => 'Jumlah uang maksimal Rp 100.000.000.',
            'total_dibayar.integer' => 'Jumlah uang harus berupa bilangan bulat.',
            'total_dibayar.min' => 'Jumlah uang harus lebih dari 0.',
            'total_dibayar.max' => 'Jumlah uang maksimal Rp 100.000.000.',
        ]);

        $member = $this->activeMembersQuery()->whereKey($validated['user_id'])->first();
        if (! $member) {
            return back()->withErrors(['user_id' => 'Anggota tidak ditemukan atau sudah berstatus demisioner.']);
        }

        $setting = PengaturanKas::current();
        $this->ensureDefaultMinggu($setting);
        $holidays = $this->activeHolidaysByDate();

        $jumlahMinggu = (int) $validated['jumlah_minggu'];
        $nominalPerMinggu = (int) $validated['nominal_per_minggu'];
        $totalDibayar = isset($validated['total_dibayar']) && $validated['total_dibayar'] !== null
            ? (int) $validated['total_dibayar']
            : ($jumlahMinggu * $nominalPerMinggu);
        $modeSisa = $validated['mode_sisa'] ?? 'sebagian';

        // Tentukan minggu paling awal yang belum lunas milik anggota ini (tepat mulai dari minggu ia bergabung)
        $activeSince = $this->memberStartSaturday($member);
        $cursor = $activeSince->copy();

        // Jika masih ada tunggakan di minggu sebelumnya yang sudah dibuat setelah aktif, mulai dari situ
        $existingPays = PembayaranKas::with('periode')
            ->where('user_id', $member->id)
            ->get()
            ->keyBy(fn (PembayaranKas $p) => $p->periode?->tanggal_mulai?->toDateString() ?? '');

        $snapshots = [];
        $affectedLabels = [];
        $totalDisalurkan = 0;

        DB::transaction(function () use (
            $request,
            $member,
            $setting,
            $holidays,
            $cursor,
            $existingPays,
            $nominalPerMinggu,
            $totalDibayar,
            $modeSisa,
            &$snapshots,
            &$affectedLabels,
            &$totalDisalurkan
        ): void {
            $remainingMoney = $totalDibayar;
            $safety = 0;
            $weeksTouched = 0;

            while ($remainingMoney > 0 && $safety < 120 && $weeksTouched < 52) {
                $safety++;
                $sat = $this->normalizeToWeekSaturday($cursor);
                $dateStr = $sat->toDateString();
                $cursor->addWeek();

                // Lewati minggu libur
                if ($holidays->has($dateStr)) {
                    continue;
                }

                // Lewati minggu yang sudah lunas / lunas_kurang
                $prevPay = $existingPays->get($dateStr);
                if ($prevPay && in_array($prevPay->status, ['lunas', 'lunas_kurang'], true)) {
                    continue;
                }

                $minggu = $this->findOrCreateMinggu($sat, $setting->nominal_standar);
                $alreadyPaid = (int) ($prevPay?->nominal_bayar ?? 0);
                $carried = (int) KekuranganKas::where('user_id', $member->id)
                    ->where('status', 'terbawa')
                    ->where('periode_tujuan_id', $minggu->id)
                    ->sum('jumlah');

                $targetForThisWeek = $nominalPerMinggu + $carried;
                $needNow = max(0, $targetForThisWeek - $alreadyPaid);

                if ($needNow <= 0) {
                    continue;
                }

                $allocate = min($remainingMoney, $needNow);
                $finalNominal = $alreadyPaid + $allocate;
                $isPartial = $finalNominal < $targetForThisWeek;
                $rowMode = $isPartial ? $modeSisa : 'sebagian';

                $snapshots[] = $this->applyMemberPayment(
                    $member,
                    $minggu,
                    $finalNominal,
                    $rowMode,
                    $nominalPerMinggu,
                    $request->user(),
                    $setting,
                    'Bayar beberapa minggu (Rp '.number_format($totalDibayar, 0, ',', '.').')'
                );

                $this->syncKasPemasukan($minggu, $request->user());

                $remainingMoney -= $allocate;
                $totalDisalurkan += $allocate;
                $weeksTouched++;
                $affectedLabels[] = 'Sabtu '.$this->formatTanggalPendek($sat, false);
            }

            RiwayatPerubahan::catat(
                'keuangan',
                'PembayaranKas',
                $member->id,
                'bayar_dimuka',
                "Mencatat pembayaran {$weeksTouched} minggu (Rp ".number_format($totalDisalurkan, 0, ',', '.').") untuk {$member->name}: ".implode(', ', $affectedLabels).'.',
                $request->user(),
                ['snapshots' => $snapshots, 'undone' => false]
            );
        });

        return back()->with(
            'success',
            "{$member->name} berhasil dicatat Rp ".number_format($totalDisalurkan, 0, ',', '.').' untuk '.count($affectedLabels).' minggu ('.implode(', ', $affectedLabels).').'
        );
    }

    /**
     * Batalkan (undo) perubahan pembayaran kas beserta kekurangan yang terbentuk darinya.
     */
    public function undoRiwayat(Request $request, RiwayatPerubahan $riwayat): RedirectResponse
    {
        $this->ensureBendahara($request);

        $data = $riwayat->perubahan;
        if ($riwayat->modul !== 'keuangan' || ! is_array($data) || empty($data['snapshots']) || ! empty($data['undone'])) {
            return back()->with('error', 'Riwayat ini tidak dapat dibatalkan.');
        }

        DB::transaction(function () use ($request, $riwayat, $data): void {
            $touchedPeriodIds = [];

            foreach (array_reverse($data['snapshots']) as $snap) {
                $userId = (int) $snap['user_id'];
                $periodeId = (int) $snap['periode_kas_id'];
                $touchedPeriodIds[$periodeId] = true;

                // Hapus kekurangan yang terbentuk dari minggu ini
                KekuranganKas::where('user_id', $userId)
                    ->where('periode_asal_id', $periodeId)
                    ->delete();

                // Pulihkan pembayaran sebelumnya
                if ($snap['payment_before'] === null) {
                    PembayaranKas::where('periode_kas_id', $periodeId)
                        ->where('user_id', $userId)
                        ->delete();
                } else {
                    PembayaranKas::updateOrCreate(
                        ['periode_kas_id' => $periodeId, 'user_id' => $userId],
                        array_merge($snap['payment_before'], ['dicatat_oleh' => $request->user()->id])
                    );
                }

                // Pulihkan kekurangan asal jika sebelumnya ada
                if (! empty($snap['origin_shortfall_before'])) {
                    KekuranganKas::updateOrCreate(
                        ['user_id' => $userId, 'periode_asal_id' => $periodeId],
                        array_merge($snap['origin_shortfall_before'], ['dibuat_oleh' => $request->user()->id])
                    );
                }

                // Pulihkan kekurangan tujuan yang sempat terlunasi/terubah
                foreach ($snap['target_shortfalls_before'] ?? [] as $tb) {
                    KekuranganKas::whereKey($tb['id'])->update([
                        'jumlah_terbayar' => $tb['jumlah_terbayar'],
                        'status' => $tb['status'],
                        'terlunasi_pada_periode_id' => $tb['terlunasi_pada_periode_id'],
                        'terlunasi_at' => $tb['status'] === 'terlunasi' ? now() : null,
                    ]);
                }
            }

            foreach (array_keys($touchedPeriodIds) as $pid) {
                $p = PeriodeKas::find($pid);
                if ($p) {
                    $this->syncKasPemasukan($p, $request->user());
                }
            }

            $data['undone'] = true;
            $riwayat->update(['perubahan' => $data]);

            RiwayatPerubahan::catat(
                'keuangan',
                'PembayaranKas',
                $riwayat->id,
                'batalkan',
                'Membatalkan (undo): '.$riwayat->ringkasan,
                $request->user()
            );
        });

        return back()->with('success', 'Pembayaran dan kekurangan terkait berhasil dibatalkan.');
    }

    public function storeLibur(Request $request): RedirectResponse
    {
        $this->ensureBendahara($request);

        $mode = $request->input('mode', 'rentang');
        $validated = $request->validate([
            'mode' => ['required', 'string', Rule::in(['rentang', 'terpisah'])],
            'tanggal_mulai' => ['required_if:mode,rentang', 'nullable', 'date'],
            'tanggal_selesai' => ['required_if:mode,rentang', 'nullable', 'date', 'after_or_equal:tanggal_mulai'],
            'tanggal_list' => ['required_if:mode,terpisah', 'nullable', 'array', 'min:1', 'max:20'],
            'tanggal_list.*' => ['date'],
            'alasan' => ['required', 'string', 'min:3', 'max:100'],
            'aksi_konflik' => ['nullable', 'string', Rule::in(['pindahkan'])],
        ], [
            'tanggal_mulai.required_if' => 'Tanggal mulai libur wajib diisi.',
            'tanggal_selesai.required_if' => 'Tanggal selesai libur wajib diisi.',
            'tanggal_selesai.after_or_equal' => 'Tanggal akhir tidak boleh lebih awal dari tanggal awal.',
            'tanggal_list.required_if' => 'Pilih minimal satu tanggal libur.',
            'alasan.required' => 'Alasan libur wajib diisi.',
            'alasan.max' => 'Alasan libur maksimal 100 karakter.',
        ]);

        $saturdays = collect();

        if ($mode === 'rentang') {
            $start = Carbon::parse($validated['tanggal_mulai'])->startOfDay();
            $end = Carbon::parse($validated['tanggal_selesai'])->startOfDay();

            if ($start->diffInDays($end) > 90) {
                return back()->withErrors(['tanggal_selesai' => 'Rentang libur maksimal 90 hari.']);
            }

            $cur = $start->copy();
            while ($cur->lte($end)) {
                if ($cur->isSaturday()) {
                    $saturdays->push($cur->toDateString());
                }
                $cur->addDay();
            }
        } else {
            foreach ($validated['tanggal_list'] as $rawDate) {
                $sat = $this->normalizeToWeekSaturday(Carbon::parse($rawDate));
                $saturdays->push($sat->toDateString());
            }
        }

        $saturdays = $saturdays->unique()->sort()->values();

        if ($saturdays->isEmpty()) {
            return back()->withErrors(['tanggal_mulai' => 'Tidak ada hari Sabtu (jadwal kumpul rutin) pada rentang tanggal yang dipilih.']);
        }

        // Cek konflik: apakah ada minggu yang sudah memiliki pembayaran > 0
        $affectedPeriods = PeriodeKas::where('tipe', 'mingguan')
            ->whereIn(DB::raw('DATE(tanggal_mulai)'), $saturdays->all())
            ->get();

        $conflictingPayments = PembayaranKas::with(['user:id,name', 'periode'])
            ->whereIn('periode_kas_id', $affectedPeriods->pluck('id'))
            ->where('nominal_bayar', '>', 0)
            ->get();

        if ($conflictingPayments->isNotEmpty() && ($validated['aksi_konflik'] ?? null) !== 'pindahkan') {
            return back()->with('libur_conflict', [
                'payload' => [
                    'mode' => $mode,
                    'tanggal_mulai' => $validated['tanggal_mulai'] ?? null,
                    'tanggal_selesai' => $validated['tanggal_selesai'] ?? null,
                    'tanggal_list' => $validated['tanggal_list'] ?? [],
                    'alasan' => strip_tags(trim($validated['alasan'])),
                ],
                'items' => $conflictingPayments->map(fn (PembayaranKas $p) => [
                    'user_name' => $p->user?->name ?? 'Anggota #'.$p->user_id,
                    'minggu_label' => $p->periode ? $this->formatMingguLabel($p->periode->tanggal_mulai) : '-',
                    'nominal_bayar' => $p->nominal_bayar,
                ])->values()->all(),
            ]);
        }

        $setting = PengaturanKas::current();
        $alasan = strip_tags(trim($validated['alasan']));

        DB::transaction(function () use ($request, $saturdays, $alasan, $conflictingPayments, $setting): void {
            foreach ($saturdays as $satDate) {
                $existing = LiburKas::withTrashed()->whereDate('tanggal', $satDate)->first();
                if ($existing) {
                    $existing->restore();
                    $existing->update([
                        'alasan' => $alasan,
                        'dibuat_oleh' => $request->user()->id,
                        'deleted_by' => null,
                    ]);
                } else {
                    LiburKas::create([
                        'tanggal' => $satDate,
                        'alasan' => $alasan,
                        'dibuat_oleh' => $request->user()->id,
                    ]);
                }
            }

            $holidays = $this->activeHolidaysByDate();

            // Jika ada konflik & bendahara memilih pindahkan pembayaran ke minggu selanjutnya yang belum lunas
            if ($conflictingPayments->isNotEmpty()) {
                foreach ($conflictingPayments as $pay) {
                    $member = User::find($pay->user_id);
                    $oldPeriode = $pay->periode;
                    if (! $member || ! $oldPeriode) {
                        continue;
                    }

                    $amountToMove = (int) $pay->nominal_bayar;

                    // Cari minggu aktif selanjutnya yang belum lunas milik anggota
                    $cursor = $oldPeriode->tanggal_mulai->copy()->addWeek();
                    $targetPeriode = null;
                    for ($i = 0; $i < 104; $i++) {
                        $candSat = $this->normalizeToWeekSaturday($cursor);
                        $cursor->addWeek();
                        if ($holidays->has($candSat->toDateString())) {
                            continue;
                        }
                        $candPeriode = $this->findOrCreateMinggu($candSat, $setting->nominal_standar);
                        $candPay = PembayaranKas::where('periode_kas_id', $candPeriode->id)
                            ->where('user_id', $member->id)
                            ->first();
                        if (! $candPay || ! in_array($candPay->status, ['lunas', 'lunas_kurang'], true)) {
                            $targetPeriode = $candPeriode;
                            break;
                        }
                    }

                    // Hapus pembayaran dari minggu yang diliburkan (tanpa menghilangkan uang: dipindah ke minggu tujuan)
                    KekuranganKas::where('user_id', $member->id)
                        ->where('periode_asal_id', $oldPeriode->id)
                        ->delete();
                    $pay->delete();
                    $this->syncKasPemasukan($oldPeriode, $request->user());

                    if ($targetPeriode) {
                        $existingTargetBayar = (int) (PembayaranKas::where('periode_kas_id', $targetPeriode->id)
                            ->where('user_id', $member->id)
                            ->value('nominal_bayar') ?? 0);

                        $this->applyMemberPayment(
                            $member,
                            $targetPeriode,
                            $existingTargetBayar + $amountToMove,
                            'sebagian',
                            null,
                            $request->user(),
                            $setting,
                            'Dipindahkan dari minggu libur ('.$this->formatTanggalPendek($oldPeriode->tanggal_mulai, false).')'
                        );
                        $this->syncKasPemasukan($targetPeriode, $request->user());
                    }
                }
            }

            $this->rerouteShortfallsOffHolidays($setting);

            $labels = $saturdays->map(fn (string $d) => $this->formatTanggalPendek(Carbon::parse($d), false))->implode(', ');
            RiwayatPerubahan::catat(
                'keuangan',
                'LiburKas',
                0,
                'tambah_libur',
                'Meliburkan '.$saturdays->count()." minggu ({$labels}) — Alasan: {$alasan}.",
                $request->user()
            );
        });

        return back()->with('success', $saturdays->count().' minggu kas berhasil diliburkan.');
    }

    public function updateLibur(Request $request, LiburKas $libur): RedirectResponse
    {
        $this->ensureBendahara($request);

        $validated = $request->validate([
            'tanggal' => ['required', 'date'],
            'alasan' => ['required', 'string', 'min:3', 'max:100'],
        ], [
            'tanggal.required' => 'Tanggal libur wajib diisi.',
            'alasan.required' => 'Alasan libur wajib diisi.',
            'alasan.max' => 'Alasan libur maksimal 100 karakter.',
        ]);

        $sat = $this->normalizeToWeekSaturday(Carbon::parse($validated['tanggal']));
        $duplicate = LiburKas::whereDate('tanggal', $sat->toDateString())
            ->where('id', '!=', $libur->id)
            ->exists();

        if ($duplicate) {
            return back()->withErrors(['tanggal' => 'Tanggal minggu tersebut sudah terdaftar sebagai libur kas.']);
        }

        $libur->update([
            'tanggal' => $sat->toDateString(),
            'alasan' => strip_tags(trim($validated['alasan'])),
        ]);

        $this->rerouteShortfallsOffHolidays(PengaturanKas::current());

        RiwayatPerubahan::catat(
            'keuangan',
            'LiburKas',
            $libur->id,
            'ubah_libur',
            'Mengubah libur kas menjadi Minggu Sabtu, '.$this->formatTanggalPendek($sat, true)." ({$libur->alasan}).",
            $request->user()
        );

        return back()->with('success', 'Data libur kas berhasil diperbarui.');
    }

    public function destroyLibur(Request $request, LiburKas $libur): RedirectResponse
    {
        $this->ensureBendahara($request);

        $label = $this->formatTanggalPendek($libur->tanggal, true);
        $alasan = $libur->alasan;
        $libur->delete(); // SoftDeletes + TracksDeletedBy -> masuk ke "Baru Dihapus" milik akun penghapus

        RiwayatPerubahan::catat(
            'keuangan',
            'LiburKas',
            $libur->id,
            'batal_libur',
            "Membatalkan libur kas Minggu Sabtu, {$label} ({$alasan}). Minggu aktif kembali sebagai tagihan.",
            $request->user()
        );

        return back()->with('success', "Libur kas {$label} dibatalkan dan minggu tersebut aktif kembali sebagai tagihan.");
    }

    public function storePemasukan(Request $request): RedirectResponse
    {
        $this->ensureBendahara($request);

        $validated = $request->validate([
            'sumber' => ['required', 'string', Rule::in(self::SUMBER_MANUAL)],
            'nominal' => ['required', 'integer', 'min:1', 'max:100000000'],
            'tanggal' => ['required', 'date'],
            'catatan' => ['nullable', 'string', 'max:500'],
            'bukti' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [
            'sumber.in' => 'Pemasukan Kas Anggota dicatat otomatis dari ceklis kas. Pilih Pembina/Alumni, Sekolah, atau Lainnya.',
            'nominal.required' => 'Jumlah uang harus lebih dari 0.',
            'nominal.integer' => 'Jumlah uang harus berupa bilangan bulat.',
            'nominal.min' => 'Jumlah uang harus lebih dari 0.',
            'nominal.max' => 'Jumlah uang maksimal Rp 100.000.000.',
            'tanggal.required' => 'Tanggal pemasukan wajib diisi.',
            'bukti.image' => 'Bukti harus berupa gambar (JPG, PNG, atau WEBP).',
            'bukti.max' => 'Ukuran foto bukti maksimal 5 MB.',
        ]);

        $buktiPath = $request->hasFile('bukti')
            ? $request->file('bukti')->store('private/keuangan/bukti', 'local')
            : null;

        $pemasukan = PemasukanKas::create([
            'sumber' => $validated['sumber'],
            'nominal' => (int) $validated['nominal'],
            'tanggal' => $validated['tanggal'],
            'catatan' => ! empty($validated['catatan']) ? strip_tags(trim($validated['catatan'])) : null,
            'bukti_path' => $buktiPath,
            'is_otomatis' => false,
            'dicatat_oleh' => $request->user()->id,
        ]);

        RiwayatPerubahan::catat(
            'keuangan',
            'PemasukanKas',
            $pemasukan->id,
            'tambah_pemasukan',
            "Mencatat pemasukan {$pemasukan->sumber} sebesar Rp ".number_format($pemasukan->nominal, 0, ',', '.').'.',
            $request->user()
        );

        return back()->with('success', 'Pemasukan berhasil dicatat.');
    }

    public function updatePemasukan(Request $request, PemasukanKas $pemasukan): RedirectResponse
    {
        $this->ensureBendahara($request);

        if ($pemasukan->is_otomatis) {
            abort(403, 'Pemasukan Kas Anggota otomatis mengikuti data ceklis kas dan tidak dapat diubah manual.');
        }

        $validated = $request->validate([
            'sumber' => ['required', 'string', Rule::in(self::SUMBER_MANUAL)],
            'nominal' => ['required', 'integer', 'min:1', 'max:100000000'],
            'tanggal' => ['required', 'date'],
            'catatan' => ['nullable', 'string', 'max:500'],
            'bukti' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [
            'nominal.required' => 'Jumlah uang harus lebih dari 0.',
            'nominal.min' => 'Jumlah uang harus lebih dari 0.',
        ]);

        $buktiPath = $pemasukan->bukti_path;
        if ($request->hasFile('bukti')) {
            if ($buktiPath && Storage::disk('local')->exists($buktiPath)) {
                Storage::disk('local')->delete($buktiPath);
            }
            $buktiPath = $request->file('bukti')->store('private/keuangan/bukti', 'local');
        }

        $pemasukan->update([
            'sumber' => $validated['sumber'],
            'nominal' => (int) $validated['nominal'],
            'tanggal' => $validated['tanggal'],
            'catatan' => ! empty($validated['catatan']) ? strip_tags(trim($validated['catatan'])) : null,
            'bukti_path' => $buktiPath,
        ]);

        RiwayatPerubahan::catat(
            'keuangan',
            'PemasukanKas',
            $pemasukan->id,
            'ubah_pemasukan',
            "Mengubah pemasukan {$pemasukan->sumber} menjadi Rp ".number_format($pemasukan->nominal, 0, ',', '.').'.',
            $request->user()
        );

        return back()->with('success', 'Data pemasukan berhasil diperbarui.');
    }

    public function destroyPemasukan(Request $request, PemasukanKas $pemasukan): RedirectResponse
    {
        $this->ensureBendahara($request);

        if ($pemasukan->is_otomatis) {
            abort(403, 'Pemasukan Kas Anggota otomatis tidak dapat dihapus manual.');
        }

        $summary = "Menghapus pemasukan {$pemasukan->sumber} sebesar Rp ".number_format($pemasukan->nominal, 0, ',', '.').'.';
        $pemasukan->delete(); // SoftDeletes + TracksDeletedBy -> masuk ke "Baru Dihapus" milik akun penghapus

        RiwayatPerubahan::catat('keuangan', 'PemasukanKas', $pemasukan->id, 'hapus_pemasukan', $summary, $request->user());

        return back()->with('success', 'Pemasukan dipindahkan ke Baru Dihapus.');
    }

    public function downloadBukti(Request $request, PemasukanKas $pemasukan): BinaryFileResponse
    {
        $this->ensureBendahara($request);

        if (! $pemasukan->bukti_path || ! Storage::disk('local')->exists($pemasukan->bukti_path)) {
            abort(404, 'Bukti pemasukan tidak ditemukan.');
        }

        return response()->file(Storage::disk('local')->path($pemasukan->bukti_path), [
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function storePengeluaran(Request $request): RedirectResponse
    {
        $this->ensureBendahara($request);

        $validated = $request->validate([
            'kategori' => ['required', 'string', Rule::in(self::KATEGORI_PENGELUARAN)],
            'nominal' => ['required', 'integer', 'min:1', 'max:100000000'],
            'tanggal' => ['required', 'date'],
            'catatan' => ['nullable', 'string', 'max:500'],
            'bukti' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [
            'kategori.required' => 'Kategori pengeluaran wajib dipilih.',
            'kategori.in' => 'Kategori pengeluaran tidak valid.',
            'nominal.required' => 'Jumlah uang harus lebih dari 0.',
            'nominal.integer' => 'Jumlah uang harus berupa bilangan bulat.',
            'nominal.min' => 'Jumlah uang harus lebih dari 0.',
            'nominal.max' => 'Jumlah uang maksimal Rp 100.000.000.',
            'tanggal.required' => 'Tanggal pengeluaran wajib diisi.',
            'bukti.image' => 'Bukti harus berupa gambar (JPG, PNG, atau WEBP).',
            'bukti.max' => 'Ukuran foto bukti maksimal 5 MB.',
        ]);

        $buktiPath = $request->hasFile('bukti')
            ? $request->file('bukti')->store('private/keuangan/bukti-pengeluaran', 'local')
            : null;

        $pengeluaran = PengeluaranKas::create([
            'kategori' => $validated['kategori'],
            'nominal' => (int) $validated['nominal'],
            'tanggal' => $validated['tanggal'],
            'catatan' => ! empty($validated['catatan']) ? strip_tags(trim($validated['catatan'])) : null,
            'bukti_path' => $buktiPath,
            'dicatat_oleh' => $request->user()->id,
        ]);

        RiwayatPerubahan::catat(
            'keuangan',
            'PengeluaranKas',
            $pengeluaran->id,
            'tambah_pengeluaran',
            "Mencatat pengeluaran {$pengeluaran->kategori} sebesar Rp ".number_format($pengeluaran->nominal, 0, ',', '.').'.',
            $request->user()
        );

        return back()->with('success', 'Pengeluaran berhasil dicatat.');
    }

    public function updatePengeluaran(Request $request, PengeluaranKas $pengeluaran): RedirectResponse
    {
        $this->ensureBendahara($request);

        $validated = $request->validate([
            'kategori' => ['required', 'string', Rule::in(self::KATEGORI_PENGELUARAN)],
            'nominal' => ['required', 'integer', 'min:1', 'max:100000000'],
            'tanggal' => ['required', 'date'],
            'catatan' => ['nullable', 'string', 'max:500'],
            'bukti' => ['nullable', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ], [
            'nominal.required' => 'Jumlah uang harus lebih dari 0.',
            'nominal.min' => 'Jumlah uang harus lebih dari 0.',
        ]);

        $buktiPath = $pengeluaran->bukti_path;
        if ($request->hasFile('bukti')) {
            if ($buktiPath && Storage::disk('local')->exists($buktiPath)) {
                Storage::disk('local')->delete($buktiPath);
            }
            $buktiPath = $request->file('bukti')->store('private/keuangan/bukti-pengeluaran', 'local');
        }

        $pengeluaran->update([
            'kategori' => $validated['kategori'],
            'nominal' => (int) $validated['nominal'],
            'tanggal' => $validated['tanggal'],
            'catatan' => ! empty($validated['catatan']) ? strip_tags(trim($validated['catatan'])) : null,
            'bukti_path' => $buktiPath,
        ]);

        RiwayatPerubahan::catat(
            'keuangan',
            'PengeluaranKas',
            $pengeluaran->id,
            'ubah_pengeluaran',
            "Mengubah pengeluaran {$pengeluaran->kategori} menjadi Rp ".number_format($pengeluaran->nominal, 0, ',', '.').'.',
            $request->user()
        );

        return back()->with('success', 'Data pengeluaran berhasil diperbarui.');
    }

    public function destroyPengeluaran(Request $request, PengeluaranKas $pengeluaran): RedirectResponse
    {
        $this->ensureBendahara($request);

        $summary = "Menghapus pengeluaran {$pengeluaran->kategori} sebesar Rp ".number_format($pengeluaran->nominal, 0, ',', '.').'.';
        $pengeluaran->delete();

        RiwayatPerubahan::catat('keuangan', 'PengeluaranKas', $pengeluaran->id, 'hapus_pengeluaran', $summary, $request->user());

        return back()->with('success', 'Pengeluaran dipindahkan ke Baru Dihapus.');
    }

    public function downloadBuktiPengeluaran(Request $request, PengeluaranKas $pengeluaran): BinaryFileResponse
    {
        $this->ensureBendahara($request);

        if (! $pengeluaran->bukti_path || ! Storage::disk('local')->exists($pengeluaran->bukti_path)) {
            abort(404, 'Bukti pengeluaran tidak ditemukan.');
        }

        return response()->file(Storage::disk('local')->path($pengeluaran->bukti_path), [
            'X-Content-Type-Options' => 'nosniff',
        ]);
    }

    public function downloadCsvTemplate(Request $request): StreamedResponse
    {
        $this->ensureBendahara($request);

        return response()->streamDownload(function () {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['Nama', 'Nominal', 'Tanggal'], ';');
            fputcsv($out, ['Aulia Sarifah Hambami', '5000', date('Y-m-d')], ';');
            fclose($out);
        }, 'template-impor-kas-fktp.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function exportExcel(Request $request): StreamedResponse
    {
        $this->ensureBendahara($request);

        $setting = PengaturanKas::current();
        $minggu = $this->resolveCurrentMinggu($setting, $request->integer('minggu_id') ?: ($request->integer('periode_id') ?: null));
        $holidays = $this->activeHolidaysByDate();
        $holiday = $holidays->get($minggu->tanggal_mulai->toDateString());
        $members = $this->activeMembersQuery()->orderBy('name')->get();
        $payments = PembayaranKas::where('periode_kas_id', $minggu->id)->get()->keyBy('user_id');
        $shortfalls = KekuranganKas::where('status', 'terbawa')
            ->where('periode_tujuan_id', $minggu->id)
            ->get()
            ->groupBy('user_id');

        return response()->streamDownload(function () use ($members, $payments, $shortfalls, $minggu, $holiday) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['No', 'Nama', 'Angkatan', 'Kelas', 'Kekurangan Terbawa', 'Total Tagihan', 'Dibayar', 'Status', 'Tanggal Bayar'], ';');
            foreach ($members as $i => $m) {
                if ($holiday) {
                    fputcsv($out, [
                        $i + 1,
                        $m->name,
                        $m->anggotaProfile?->formatted_angkatan ?? '-',
                        $m->anggotaProfile?->formatted_kelas ?? '-',
                        0,
                        0,
                        0,
                        'LIBUR ('.$holiday->alasan.')',
                        '-',
                    ], ';');

                    continue;
                }

                $p = $payments->get($m->id);
                $carried = (int) ($shortfalls->get($m->id) ?? collect())->sum(fn (KekuranganKas $k) => $k->sisa());
                $tagihan = $minggu->nominal_standar + $carried;
                $bayar = (int) ($p?->nominal_bayar ?? 0);
                $status = $p?->status ?? 'belum';
                $statusLabel = $this->formatStatusLabel($status, (int) ($p?->kekurangan_dibawa ?? 0));

                fputcsv($out, [
                    $i + 1,
                    $m->name,
                    $m->anggotaProfile?->formatted_angkatan ?? '-',
                    $m->anggotaProfile?->formatted_kelas ?? '-',
                    $carried,
                    $tagihan,
                    $bayar,
                    $statusLabel,
                    $p?->tanggal_bayar?->format('Y-m-d') ?? '-',
                ], ';');
            }
            fclose($out);
        }, 'rekap-kas-minggu-'.$minggu->tanggal_mulai->format('Ymd').'.csv', [
            'Content-Type' => 'text/csv; charset=UTF-8',
        ]);
    }

    public function exportPdf(Request $request)
    {
        $this->ensureBendahara($request);

        $setting = PengaturanKas::current();
        $minggu = $this->resolveCurrentMinggu($setting, $request->integer('minggu_id') ?: ($request->integer('periode_id') ?: null));
        $holidays = $this->activeHolidaysByDate();
        $holiday = $holidays->get($minggu->tanggal_mulai->toDateString());
        $members = $this->activeMembersQuery()->orderBy('name')->get();
        $payments = PembayaranKas::where('periode_kas_id', $minggu->id)->get()->keyBy('user_id');
        $shortfalls = KekuranganKas::where('status', 'terbawa')
            ->where('periode_tujuan_id', $minggu->id)
            ->get()
            ->groupBy('user_id');

        $rows = $members->map(function (User $m) use ($payments, $shortfalls, $minggu, $holiday): array {
            if ($holiday) {
                return [
                    'name' => $m->name,
                    'angkatan' => $m->anggotaProfile?->formatted_angkatan ?? '-',
                    'kelas' => $m->anggotaProfile?->formatted_kelas ?? '-',
                    'kekurangan_terbawa' => 0,
                    'tagihan' => 0,
                    'bayar' => 0,
                    'sisa' => 0,
                    'status' => 'libur',
                    'status_label' => 'LIBUR',
                ];
            }

            $p = $payments->get($m->id);
            $carried = (int) ($shortfalls->get($m->id) ?? collect())->sum(fn (KekuranganKas $k) => $k->sisa());
            $tagihan = $minggu->nominal_standar + $carried;
            $bayar = (int) ($p?->nominal_bayar ?? 0);
            $status = $p?->status ?? 'belum';
            $sisa = in_array($status, ['lunas', 'lunas_kurang'], true) ? 0 : max(0, $tagihan - $bayar);

            return [
                'name' => $m->name,
                'angkatan' => $m->anggotaProfile?->formatted_angkatan ?? '-',
                'kelas' => $m->anggotaProfile?->formatted_kelas ?? '-',
                'kekurangan_terbawa' => $carried,
                'tagihan' => $tagihan,
                'bayar' => $bayar,
                'sisa' => $sisa,
                'status' => $status,
                'status_label' => $this->formatStatusLabel($status, (int) ($p?->kekurangan_dibawa ?? 0)),
            ];
        });

        $pdf = Pdf::loadView('pdf.kas', [
            'mingguLabel' => $this->formatMingguLabel($minggu->tanggal_mulai),
            'liburAlasan' => $holiday?->alasan,
            'rows' => $rows,
            'totalTerkumpul' => (int) $rows->sum('bayar'),
            'totalTunggakan' => (int) $rows->sum('sisa'),
            'totalKekuranganTerbawa' => (int) $rows->sum('kekurangan_terbawa'),
            'dicetakOleh' => $request->user()->name,
        ])->setPaper('a4', 'portrait');

        return $pdf->download('laporan-kas-minggu-'.$minggu->tanggal_mulai->format('Ymd').'.pdf');
    }
}
