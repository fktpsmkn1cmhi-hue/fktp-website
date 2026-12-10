<?php

use App\Enums\Role;
use App\Models\AnggotaProfile;
use App\Models\Berita;
use App\Models\KategoriBerita;
use App\Models\KekuranganKas;
use App\Models\LiburKas;
use App\Models\PemasukanKas;
use App\Models\PembayaranKas;
use App\Models\PengaturanKas;
use App\Models\PengeluaranKas;
use App\Models\PeriodeKas;
use App\Models\RiwayatPerubahan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;

uses(RefreshDatabase::class);

function makeKeuanganUser(string $role, ?string $jabatan = null, string $status = 'aktif'): User
{
    $user = User::factory()->create([
        'role' => $role,
        'created_at' => Carbon::today()->subWeeks(4),
    ]);

    AnggotaProfile::create([
        'user_id' => $user->id,
        'kelas' => 'C',
        'jurusan' => 'Sistem Informasi Jaringan dan Aplikasi (SIJA)',
        'jabatan' => $jabatan ?? ($role === Role::Pengurus->value ? 'Pengurus' : 'Anggota'),
        'divisi' => $role === Role::Pengurus->value ? 'Inti' : null,
        'status' => $status,
        'angkatan' => 'Angkatan 1 (@51)',
        'angkatan_fktp' => 1,
        'angkatan_sekolah' => 51,
        'tahun_angkatan' => 2026,
        'onboarding_completed' => true,
    ]);

    return $user->fresh('anggotaProfile');
}

function saturdayForOffset(int $weeksOffset = 0): Carbon
{
    $today = Carbon::today();
    $sat = $today->isSaturday() ? $today->copy() : $today->copy()->next(Carbon::SATURDAY);

    return $sat->addWeeks($weeksOffset);
}

test('validasi bayar beberapa minggu menolak 0, kosong, negatif, desimal, huruf, dan menerima nominal bebas', function () {
    $bendahara = makeKeuanganUser(Role::Pengurus->value, 'Bendahara Umum');
    $anggota = makeKeuanganUser(Role::Anggota->value, 'Anggota');

    foreach ([0, '', -1, 2.5, 'abc'] as $invalid) {
        $this->actingAs($bendahara)
            ->post(route('dashboard.keuangan.kas.advance'), [
                'user_id' => $anggota->id,
                'jumlah_minggu' => $invalid,
                'nominal_per_minggu' => 5000,
            ])
            ->assertSessionHasErrors(['jumlah_minggu']);

        $this->actingAs($bendahara)
            ->post(route('dashboard.keuangan.kas.advance'), [
                'user_id' => $anggota->id,
                'jumlah_minggu' => 4,
                'nominal_per_minggu' => $invalid,
            ])
            ->assertSessionHasErrors(['nominal_per_minggu']);
    }

    // Nominal bebas Rp 2.000 & 4 minggu lolos
    $this->actingAs($bendahara)
        ->post(route('dashboard.keuangan.kas.advance'), [
            'user_id' => $anggota->id,
            'jumlah_minggu' => 4,
            'nominal_per_minggu' => 2000,
            'total_dibayar' => 8000,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect(PembayaranKas::where('user_id', $anggota->id)->where('status', 'lunas')->count())->toBe(4);
    expect((int) PembayaranKas::where('user_id', $anggota->id)->sum('nominal_bayar'))->toBe(8000);
});

test('bayar 4 minggu melewati minggu libur dan status LUNAS hanya muncul pada minggu yang terbayar', function () {
    $bendahara = makeKeuanganUser(Role::Pengurus->value, 'Bendahara Umum');
    $anggota = makeKeuanganUser(Role::Anggota->value, 'Anggota');
    $anggota->forceFill(['created_at' => saturdayForOffset(0)->subDay()])->save();

    $sat0 = saturdayForOffset(0);
    $sat1 = saturdayForOffset(1);
    $sat2 = saturdayForOffset(2);
    $sat3 = saturdayForOffset(3);
    $sat4 = saturdayForOffset(4);
    $sat5 = saturdayForOffset(5);

    // Liburkan minggu ke-2 (sat1)
    LiburKas::create([
        'tanggal' => $sat1->toDateString(),
        'alasan' => 'Libur Semester',
        'dibuat_oleh' => $bendahara->id,
    ]);

    $this->actingAs($bendahara)
        ->post(route('dashboard.keuangan.kas.advance'), [
            'user_id' => $anggota->id,
            'jumlah_minggu' => 4,
            'nominal_per_minggu' => 5000,
            'total_dibayar' => 20000,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    // Minggu yang dibayar harus 4 minggu non-libur: sat0, sat2, sat3, sat4 (sat1 libur dilewati!)
    $paidDates = PembayaranKas::with('periode')
        ->where('user_id', $anggota->id)
        ->where('status', 'lunas')
        ->get()
        ->map(fn ($p) => $p->periode->tanggal_mulai->toDateString())
        ->sort()
        ->values()
        ->all();

    expect($paidDates)->toBe([
        $sat0->toDateString(),
        $sat2->toDateString(),
        $sat3->toDateString(),
        $sat4->toDateString(),
    ]);

    // Buka minggu sat4 -> status LUNAS; buka minggu sat5 (belum dibayar) -> status BELUM
    $p4 = PeriodeKas::whereDate('tanggal_mulai', $sat4->toDateString())->firstOrFail();
    $p5 = PeriodeKas::whereDate('tanggal_mulai', $sat5->toDateString())->firstOrFail();

    $resp4 = $this->actingAs($bendahara)->get(route('dashboard.keuangan', ['minggu_id' => $p4->id]))->assertOk();
    $row4 = collect($resp4->viewData('page')['props']['checklist'])->firstWhere('user_id', $anggota->id);
    expect($row4['status'])->toBe('lunas');

    $resp5 = $this->actingAs($bendahara)->get(route('dashboard.keuangan', ['minggu_id' => $p5->id]))->assertOk();
    $row5 = collect($resp5->viewData('page')['props']['checklist'])->firstWhere('user_id', $anggota->id);
    expect($row5['status'])->toBe('belum');
});

test('lunas dengan kekurangan dibawa, pelunasan urutan kekurangan lama dulu, melewati minggu libur, dan undo membatalkan kekurangan', function () {
    $bendahara = makeKeuanganUser(Role::Pengurus->value, 'Bendahara Umum');
    $anggota = makeKeuanganUser(Role::Anggota->value, 'Anggota');
    PengaturanKas::current()->update(['nominal_standar' => 5000]);

    $sat0 = saturdayForOffset(0);
    $sat1 = saturdayForOffset(1);
    $sat2 = saturdayForOffset(2);

    $p0 = PeriodeKas::create([
        'tipe' => 'mingguan',
        'tanggal_mulai' => $sat0->toDateString(),
        'tanggal_selesai' => $sat0->toDateString(),
        'nama' => 'Minggu Sabtu, '.$sat0->format('d M Y'),
        'nominal_standar' => 5000,
    ]);

    // Liburkan sat1 agar kekurangan dari sat0 langsung melompat ke sat2
    LiburKas::create([
        'tanggal' => $sat1->toDateString(),
        'alasan' => 'Libur Nasional',
        'dibuat_oleh' => $bendahara->id,
    ]);

    // 1. Bayar Rp 3.000 dengan "Anggap lunas, kekurangan dibawa"
    $this->actingAs($bendahara)
        ->post(route('dashboard.keuangan.kas.bulk'), [
            'periode_kas_id' => $p0->id,
            'items' => [
                ['user_id' => $anggota->id, 'nominal_bayar' => 3000, 'mode_kurang' => 'lunas_kurang'],
            ],
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $pay0 = PembayaranKas::where('periode_kas_id', $p0->id)->where('user_id', $anggota->id)->firstOrFail();
    expect($pay0->status)->toBe('lunas_kurang');
    expect($pay0->kekurangan_dibawa)->toBe(2000);
    // Pemasukan otomatis HANYA mencatat uang yang benar-benar dibayar (Rp 3.000)
    expect((int) PemasukanKas::where('periode_kas_id', $p0->id)->value('nominal'))->toBe(3000);

    // Kekurangan melewati minggu libur (sat1) dan masuk ke sat2
    $p2 = PeriodeKas::whereDate('tanggal_mulai', $sat2->toDateString())->firstOrFail();
    $shortfall = KekuranganKas::where('user_id', $anggota->id)->where('periode_asal_id', $p0->id)->firstOrFail();
    expect($shortfall->periode_tujuan_id)->toBe($p2->id);
    expect($shortfall->jumlah)->toBe(2000);
    expect($shortfall->status)->toBe('terbawa');

    // Di minggu sat2, tagihan anggota otomatis menjadi Rp 7.000 (Rp 5.000 + Rp 2.000)
    $resp2 = $this->actingAs($bendahara)->get(route('dashboard.keuangan', ['minggu_id' => $p2->id]))->assertOk();
    $row2 = collect($resp2->viewData('page')['props']['checklist'])->firstWhere('user_id', $anggota->id);
    expect($row2['nominal_tagihan'])->toBe(7000);
    expect($row2['kekurangan_terbawa'])->toBe(2000);

    // 2. Bayar Rp 4.000 (< Rp 7.000) dengan mode 'sebagian': kekurangan lama Rp 2.000 terlunasi dulu!
    $this->actingAs($bendahara)
        ->post(route('dashboard.keuangan.kas.bulk'), [
            'periode_kas_id' => $p2->id,
            'items' => [
                ['user_id' => $anggota->id, 'nominal_bayar' => 4000, 'mode_kurang' => 'sebagian'],
            ],
        ])
        ->assertRedirect();

    expect($shortfall->fresh()->status)->toBe('terlunasi');
    expect($shortfall->fresh()->jumlah_terbayar)->toBe(2000);

    // 3. Bayar penuh Rp 7.000 pada sat2 -> lunas & kekurangan terlunasi
    $this->actingAs($bendahara)
        ->post(route('dashboard.keuangan.kas.bulk'), [
            'periode_kas_id' => $p2->id,
            'items' => [
                ['user_id' => $anggota->id, 'nominal_bayar' => 7000, 'mode_kurang' => 'sebagian'],
            ],
        ])
        ->assertRedirect();

    expect(PembayaranKas::where('periode_kas_id', $p2->id)->where('user_id', $anggota->id)->value('status'))->toBe('lunas');
    expect($shortfall->fresh()->status)->toBe('terlunasi');

    // 4. Undo pembayaran p0 membatalkan kekurangan yang terbentuk darinya
    $riwayatP0 = RiwayatPerubahan::where('modul', 'keuangan')->where('entitas_id', $p0->id)->where('aksi', 'simpan_massal')->firstOrFail();
    $this->actingAs($bendahara)
        ->post(route('dashboard.keuangan.kas.undo', $riwayatP0->id))
        ->assertRedirect();

    expect(KekuranganKas::where('user_id', $anggota->id)->where('periode_asal_id', $p0->id)->exists())->toBeFalse();
});

test('libur pada minggu yang sudah ada pembayaran memicu konflik lalu bisa dipindahkan tanpa mengurangi total pemasukan', function () {
    $bendahara = makeKeuanganUser(Role::Pengurus->value, 'Bendahara Umum');
    $anggota = makeKeuanganUser(Role::Anggota->value, 'Anggota');

    $sat0 = saturdayForOffset(0);
    $sat1 = saturdayForOffset(1);
    $p0 = PeriodeKas::create([
        'tipe' => 'mingguan',
        'tanggal_mulai' => $sat0->toDateString(),
        'tanggal_selesai' => $sat0->toDateString(),
        'nama' => 'Minggu Sabtu, '.$sat0->format('d M Y'),
        'nominal_standar' => 5000,
    ]);

    $this->actingAs($bendahara)
        ->post(route('dashboard.keuangan.kas.bulk'), [
            'periode_kas_id' => $p0->id,
            'items' => [['user_id' => $anggota->id, 'nominal_bayar' => 5000]],
        ])
        ->assertRedirect();

    $totalBefore = (int) PemasukanKas::sum('nominal');
    expect($totalBefore)->toBe(5000);

    // Meliburkan sat0 tanpa aksi_konflik -> mengembalikan libur_conflict di session dan tidak membuat libur
    $this->actingAs($bendahara)
        ->post(route('dashboard.keuangan.libur.store'), [
            'mode' => 'rentang',
            'tanggal_mulai' => $sat0->toDateString(),
            'tanggal_selesai' => $sat0->toDateString(),
            'alasan' => 'Ujian Sekolah',
        ])
        ->assertRedirect()
        ->assertSessionHas('libur_conflict');

    expect(LiburKas::count())->toBe(0);

    // Pilih pindahkan -> libur tersimpan, pembayaran pindah ke sat1, total pemasukan tetap Rp 5.000
    $this->actingAs($bendahara)
        ->post(route('dashboard.keuangan.libur.store'), [
            'mode' => 'rentang',
            'tanggal_mulai' => $sat0->toDateString(),
            'tanggal_selesai' => $sat0->toDateString(),
            'alasan' => 'Ujian Sekolah',
            'aksi_konflik' => 'pindahkan',
        ])
        ->assertRedirect()
        ->assertSessionMissing('libur_conflict');

    expect(LiburKas::whereDate('tanggal', $sat0->toDateString())->exists())->toBeTrue();
    expect((int) PemasukanKas::sum('nominal'))->toBe(5000);
    $p1 = PeriodeKas::whereDate('tanggal_mulai', $sat1->toDateString())->firstOrFail();
    expect(PembayaranKas::where('periode_kas_id', $p1->id)->where('user_id', $anggota->id)->value('nominal_bayar'))->toBe(5000);

    // Batalkan libur -> masuk ke Baru Dihapus milik bendahara & minggu aktif kembali
    $libur = LiburKas::firstOrFail();
    $this->actingAs($bendahara)
        ->delete(route('dashboard.keuangan.libur.destroy', $libur->id))
        ->assertRedirect();

    expect(LiburKas::count())->toBe(0);
    expect(LiburKas::withTrashed()->find($libur->id)->deleted_by)->toBe($bendahara->id);
});

test('baru dihapus bersifat pribadi per akun: akun lain termasuk admin tidak bisa melihat, memulihkan, atau menghapus permanen sampah milik akun A', function () {
    $akunA = makeKeuanganUser(Role::Pengurus->value, 'Bendahara Umum');
    $akunB = makeKeuanganUser(Role::Admin->value, 'Admin');

    $kat = KategoriBerita::create(['nama' => 'Umum', 'slug' => 'umum-trash', 'warna_badge' => '#1E3A8A']);
    $berita = Berita::create([
        'penulis_id' => $akunA->id,
        'kategori_id' => $kat->id,
        'judul' => 'Berita Milik A',
        'slug' => 'berita-milik-a',
        'ringkasan' => 'Ringkasan.',
        'konten' => 'Konten.',
        'gambar_utama' => 'https://example.com/a.jpg',
        'estimasi_baca' => '1 Menit',
        'is_published' => true,
        'published_at' => now(),
    ]);

    $pemasukan = PemasukanKas::create([
        'sumber' => 'Sekolah',
        'nominal' => 50000,
        'tanggal' => now()->toDateString(),
        'is_otomatis' => false,
        'dicatat_oleh' => $akunA->id,
    ]);

    // Akun A menghapus berita dan pemasukan
    $this->actingAs($akunA)->delete(route('dashboard.berita.destroy', $berita->id))->assertRedirect();
    $this->actingAs($akunA)->delete(route('dashboard.keuangan.pemasukan.destroy', $pemasukan->id))->assertRedirect();

    // Baru Dihapus milik A menampilkan keduanya
    $respA = $this->actingAs($akunA)->get(route('dashboard.tong-sampah'))->assertOk();
    $itemsA = collect($respA->viewData('page')['props']['items']);
    expect($itemsA->where('modul', 'berita')->pluck('id')->all())->toContain($berita->id);
    expect($itemsA->where('modul', 'pemasukan')->pluck('id')->all())->toContain($pemasukan->id);

    // Baru Dihapus milik B (meski Admin!) TIDAK menampilkan item milik A dan count = 0
    $respB = $this->actingAs($akunB)->get(route('dashboard.tong-sampah'))->assertOk();
    expect($respB->viewData('page')['props']['stats']['total'])->toBe(0);

    // B mencoba pulihkan atau hapus permanen item milik A lewat URL -> DITOLAK 404
    $this->actingAs($akunB)->post(route('dashboard.tong-sampah.restore', ['modul' => 'pemasukan', 'id' => $pemasukan->id]))->assertNotFound();
    $this->actingAs($akunB)->delete(route('dashboard.tong-sampah.force-delete', ['modul' => 'berita', 'id' => $berita->id]))->assertNotFound();

    // A memulihkan pemasukan dan menghapus permanen berita -> berhasil
    $this->actingAs($akunA)->post(route('dashboard.tong-sampah.restore', ['modul' => 'pemasukan', 'id' => $pemasukan->id]))->assertRedirect();
    expect(PemasukanKas::find($pemasukan->id))->not->toBeNull();

    $this->actingAs($akunA)->delete(route('dashboard.tong-sampah.force-delete', ['modul' => 'berita', 'id' => $berita->id]))->assertRedirect();
    expect(Berita::withTrashed()->find($berita->id))->toBeNull();
});

test('role selain bendahara hanya melihat status kas pribadi, dan hanya sekretaris yang boleh CRUD notulensi serta laporan/proposal', function () {
    $ketua = makeKeuanganUser(Role::Pengurus->value, 'Ketua Umum');
    $wakil = makeKeuanganUser(Role::Pengurus->value, 'Wakil Ketua Umum');
    $sekretaris = makeKeuanganUser(Role::Pengurus->value, 'Sekretaris Umum');
    $bendahara = makeKeuanganUser(Role::Pengurus->value, 'Bendahara Umum');
    $pembina = User::factory()->create(['role' => Role::Mentor->value]);
    $anggota = makeKeuanganUser(Role::Anggota->value, 'Anggota');

    // 1. KEUANGAN & KAS: selain Bendahara (Ketua, Wakil, Sekretaris, Pembina, Anggota) HANYA melihat kas pribadi (mode = anggota)
    foreach ([$ketua, $wakil, $sekretaris, $pembina, $anggota] as $actor) {
        $res = $this->actingAs($actor)->get(route('dashboard.keuangan'))->assertOk();
        $props = $res->viewData('page')['props'];
        expect($props['mode'])->toBe('anggota');
        expect($props)->not->toHaveKey('checklist');
        expect($props)->not->toHaveKey('rekapMatrix');
        expect($props)->not->toHaveKey('pemasukanList');

        $this->actingAs($actor)->get(route('dashboard.keuangan.kas.export-pdf'))->assertForbidden();
        $this->actingAs($actor)->get(route('dashboard.keuangan.kas.export-excel'))->assertForbidden();
        $this->actingAs($actor)->post(route('dashboard.keuangan.libur.store'), [
            'mode' => 'rentang',
            'tanggal_mulai' => saturdayForOffset(0)->toDateString(),
            'tanggal_selesai' => saturdayForOffset(0)->toDateString(),
            'alasan' => 'Coba Libur',
        ])->assertForbidden();
        $this->actingAs($actor)->post(route('dashboard.keuangan.kas.advance'), [
            'user_id' => $anggota->id,
            'jumlah_minggu' => 2,
            'nominal_per_minggu' => 5000,
        ])->assertForbidden();
    }

    // Bendahara boleh mengelola keuangan & ekspor
    $this->actingAs($bendahara)->get(route('dashboard.keuangan'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page->where('mode', 'bendahara'));
    $this->actingAs($bendahara)->get(route('dashboard.keuangan.kas.export-pdf'))->assertOk();

    // 2. NOTULENSI: hanya Pengurus & Pembina bisa melihat (Anggota 403), dan hanya Sekretaris bisa CRUD
    $this->actingAs($anggota)->get(route('dashboard.notulensi'))->assertForbidden();
    foreach ([$ketua, $wakil, $bendahara, $pembina] as $reader) {
        $this->actingAs($reader)->get(route('dashboard.notulensi'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('canManage', false));

        $this->actingAs($reader)->post(route('dashboard.notulensi.store'), [
            'judul' => 'Coba Buat Notulensi',
            'tipe_rapat' => 'Rapat Pengurus',
            'tanggal_rapat' => now()->toDateString(),
            'tempat' => 'Lab',
            'agenda' => 'Agenda',
            'hasil_keputusan' => 'Keputusan',
            'status' => 'terbit',
        ])->assertForbidden();
    }

    // 3. LAPORAN & PROPOSAL: Sekretaris bisa CRUD template & laporan; Bendahara bisa upload hasil laporan; Pembina, Ketua, Wakil read-only
    $this->actingAs($anggota)->get(route('dashboard.laporan'))->assertForbidden();
    foreach ([$ketua, $wakil, $pembina] as $reader) {
        $this->actingAs($reader)->get(route('dashboard.laporan'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page->where('canManage', false)->where('canManageLaporan', false));

        $this->actingAs($reader)->post(route('dashboard.laporan.store'), [
            'nama_kegiatan' => 'Proposal Tech Expo',
            'kategori' => 'Proposal',
            'ringkasan_pelaksanaan' => 'Proposal kegiatan tahunan FKTP.',
        ])->assertForbidden();
    }

    // Bendahara bisa upload hasil laporan (misal Laporan Keuangan), tetapi tidak bisa buat template
    $this->actingAs($bendahara)->post(route('dashboard.laporan.store'), [
        'nama_kegiatan' => 'Laporan Keuangan Desember 2026',
        'kategori' => 'Laporan Keuangan',
        'ringkasan_pelaksanaan' => 'Rekapitulasi pemasukan dan pengeluaran kas.',
    ])->assertRedirect();

    // Sekretaris (meski ber-role admin) tetap tidak boleh CRUD keuangan, dan Bendahara (meski ber-role admin) tetap tidak boleh buat notulensi
    $sekreAdmin = makeKeuanganUser(Role::Admin->value, 'Sekretaris');
    $bendaharaAdmin = makeKeuanganUser(Role::Admin->value, 'Bendahara');
    expect($sekreAdmin->isBendahara())->toBeFalse();
    expect($sekreAdmin->isSekretaris())->toBeTrue();
    expect($bendaharaAdmin->isSekretaris())->toBeFalse();
    expect($bendaharaAdmin->isBendahara())->toBeTrue();
    expect($bendaharaAdmin->canUploadLaporan())->toBeTrue();

    // Sekretaris berhasil mengunggah Proposal
    $this->actingAs($sekretaris)->post(route('dashboard.laporan.store'), [
        'nama_kegiatan' => 'Proposal Tech Expo 2026',
        'kategori' => 'Proposal',
        'ringkasan_pelaksanaan' => 'Proposal kegiatan pameran teknologi siswa SMKN 1 Cimahi.',
    ])->assertRedirect();
});

test('anggota hanya ditagih mulai dari minggu tanggal ia bergabung dan bendahara dapat membuka minggu sebelumnya', function () {
    $bendahara = makeKeuanganUser(Role::Pengurus->value, 'Bendahara Umum');
    $anggotaLama = makeKeuanganUser(Role::Anggota->value, 'Anggota');
    $anggotaBaru = makeKeuanganUser(Role::Anggota->value, 'Anggota');

    $satLama = saturdayForOffset(-3);
    $satIni = saturdayForOffset(0);

    $anggotaLama->forceFill(['created_at' => $satLama->copy()->subDay()])->save();
    $anggotaBaru->forceFill(['created_at' => $satIni->copy()->subDay()])->save();

    // 1. Tampilan user anggota baru TIDAK menampilkan minggu sebelum ia bergabung (satLama)
    $respBaru = $this->actingAs($anggotaBaru)->get(route('dashboard.keuangan'))->assertOk();
    $riwayatDates = collect($respBaru->viewData('page')['props']['myKas']['riwayat'])->pluck('tanggal_mulai')->all();
    expect($riwayatDates)->not->toContain($satLama->toDateString());
    expect($riwayatDates)->toContain($satIni->toDateString());

    // 2. Bendahara dapat memilih minggu lama (satLama), dan hanya anggotaLama yang muncul di ceklis minggu itu
    $pLama = PeriodeKas::whereDate('tanggal_mulai', $satLama->toDateString())->firstOrFail();
    $respBendaharaLama = $this->actingAs($bendahara)
        ->get(route('dashboard.keuangan', ['minggu_id' => $pLama->id]))
        ->assertOk();
    $checklistIds = collect($respBendaharaLama->viewData('page')['props']['checklist'])->pluck('user_id')->all();
    expect($checklistIds)->toContain($anggotaLama->id)->not->toContain($anggotaBaru->id);
});

test('bendahara dapat CRUD pengeluaran kas, saldo kas otomatis berkurang, dan pengeluaran terhapus masuk baru dihapus pribadi', function () {
    $bendahara = makeKeuanganUser(Role::Pengurus->value, 'Bendahara Umum');
    $ketua = makeKeuanganUser(Role::Pengurus->value, 'Ketua Umum');

    // Selain bendahara ditolak mencatat pengeluaran
    $this->actingAs($ketua)->post(route('dashboard.keuangan.pengeluaran.store'), [
        'kategori' => 'Operasional',
        'nominal' => 15000,
        'tanggal' => now()->toDateString(),
    ])->assertForbidden();

    // Catat pemasukan Rp 100.000 & pengeluaran Rp 35.000 -> saldo = Rp 65.000
    $this->actingAs($bendahara)->post(route('dashboard.keuangan.pemasukan.store'), [
        'sumber' => 'Sekolah',
        'nominal' => 100000,
        'tanggal' => now()->toDateString(),
    ])->assertRedirect();

    $this->actingAs($bendahara)->post(route('dashboard.keuangan.pengeluaran.store'), [
        'kategori' => 'Perlengkapan',
        'nominal' => 35000,
        'tanggal' => now()->toDateString(),
        'catatan' => 'Beli kabel dan spidol',
    ])->assertRedirect();

    $resp = $this->actingAs($bendahara)->get(route('dashboard.keuangan'))->assertOk();
    $summary = $resp->viewData('page')['props']['summary'];
    expect($summary['total_pemasukan'])->toBe(100000);
    expect($summary['total_pengeluaran'])->toBe(35000);
    expect($summary['saldo_kas'])->toBe(65000);

    // Hapus pengeluaran -> masuk Baru Dihapus milik bendahara saja
    $pengeluaran = PengeluaranKas::firstOrFail();
    $this->actingAs($bendahara)->delete(route('dashboard.keuangan.pengeluaran.destroy', $pengeluaran->id))->assertRedirect();

    $trashBendahara = $this->actingAs($bendahara)->get(route('dashboard.tong-sampah'))->assertOk();
    expect($trashBendahara->viewData('page')['props']['stats']['pengeluaran'])->toBe(1);

    $trashKetua = $this->actingAs($ketua)->get(route('dashboard.tong-sampah'))->assertOk();
    expect($trashKetua->viewData('page')['props']['stats']['total'])->toBe(0);
});
