<?php

use App\Enums\Role;
use App\Models\AnggotaProfile;
use App\Models\NotulensiRapat;
use App\Models\PemasukanKas;
use App\Models\PembayaranKas;
use App\Models\TemplateLaporan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

uses(RefreshDatabase::class);

function makeRoleUser(Role $role, array $profile = []): User
{
    $user = User::factory()->create(['role' => $role]);
    if (! empty($profile)) {
        AnggotaProfile::create(array_merge([
            'user_id' => $user->id,
            'kelas' => 'A',
            'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
            'jabatan' => 'Anggota',
            'divisi' => 'Pendidikan',
            'angkatan' => 'Angkatan 1 (@51)',
            'angkatan_fktp' => 1,
            'angkatan_sekolah' => 51,
            'tahun_angkatan' => 2026,
            'status' => 'aktif',
            'onboarding_completed' => true,
        ], $profile));
    }

    return $user->fresh('anggotaProfile');
}

test('notulensi dikelola sekretaris, draf tersembunyi dari pengurus lain & pembina, dan anggota ditolak', function () {
    Storage::fake('local');

    $sekretaris = makeRoleUser(Role::Pengurus, ['divisi' => 'Inti', 'jabatan' => 'Sekretaris']);
    $pengurusLain = makeRoleUser(Role::Pengurus, ['divisi' => 'Media', 'jabatan' => 'Anggota Divisi']);
    $pembina = makeRoleUser(Role::Mentor);
    $anggota = makeRoleUser(Role::Anggota, ['jabatan' => 'Anggota']);

    // Anggota ditolak 403
    $this->actingAs($anggota)->get(route('dashboard.notulensi'))->assertForbidden();

    // Pengurus biasa tidak bisa membuat notulensi
    $this->actingAs($pengurusLain)->post(route('dashboard.notulensi.store'), [
        'judul' => 'Rapat Tidak Sah',
        'tipe_rapat' => 'Rapat Pengurus',
        'tanggal_rapat' => now()->toDateString(),
        'tempat' => 'Lab',
        'agenda' => 'Agenda',
        'status' => 'terbit',
    ])->assertForbidden();

    // Sekretaris membuat Draf
    $this->actingAs($sekretaris)->post(route('dashboard.notulensi.store'), [
        'judul' => 'Draf Rapat Pengurus Rahasia',
        'tipe_rapat' => 'Rapat Pengurus',
        'tanggal_rapat' => now()->toDateString(),
        'jam_rapat' => '09:00 WIB',
        'tempat' => 'Ruang FKTP',
        'agenda' => 'Persiapan acara.',
        'pembahasan' => 'Detail pembahasan.',
        'hasil_keputusan' => 'Keputusan sementara.',
        'status' => 'draf',
        'peserta_ids' => [$sekretaris->id, $pengurusLain->id],
    ])->assertRedirect();

    $draf = NotulensiRapat::where('judul', 'Draf Rapat Pengurus Rahasia')->firstOrFail();

    // Pembina tidak boleh melihat draf di daftar atau ekspor PDF draf
    $pembinaList = collect($this->actingAs($pembina)->get(route('dashboard.notulensi'))->viewData('page')['props']['notulensiList'])->pluck('judul')->all();
    expect($pembinaList)->not->toContain('Draf Rapat Pengurus Rahasia');
    $this->actingAs($pembina)->get(route('dashboard.notulensi.pdf', $draf->id))->assertForbidden();

    // Sekretaris menerbitkan notulensi
    $this->actingAs($sekretaris)->post(route('dashboard.notulensi.update', $draf->id), [
        'judul' => 'Notulensi Rapat Resmi',
        'tipe_rapat' => 'Rapat Pengurus',
        'tanggal_rapat' => now()->toDateString(),
        'tempat' => 'Ruang FKTP',
        'agenda' => 'Persiapan acara.',
        'hasil_keputusan' => 'Disetujui bersama.',
        'status' => 'terbit',
        'peserta_ids' => [$sekretaris->id, $pembina->id],
    ])->assertRedirect();

    // Pembina sekarang bisa melihat, berkomentar, dan ekspor PDF
    $this->actingAs($pembina)->post(route('dashboard.notulensi.komentar', $draf->id), [
        'isi' => 'Bagus, pastikan jadwal sesuai kalender sekolah.',
    ])->assertRedirect();

    $this->actingAs($pembina)->get(route('dashboard.notulensi.pdf', $draf->id))->assertOk();
});

test('perpustakaan template laporan mendukung versi, kembalikan versi lama, dan penyimpanan privat', function () {
    Storage::fake('local');

    $sekretaris = makeRoleUser(Role::Pengurus, ['divisi' => 'Inti', 'jabatan' => 'Sekretaris']);
    $pembina = makeRoleUser(Role::Mentor);
    $anggota = makeRoleUser(Role::Anggota, ['jabatan' => 'Anggota']);

    $v1File = UploadedFile::fake()->create('template-lpj-v1.docx', 150, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    $v2File = UploadedFile::fake()->create('template-lpj-v2.docx', 160, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

    // Anggota ditolak
    $this->actingAs($anggota)->get(route('dashboard.laporan'))->assertForbidden();

    // Pembina tidak boleh upload template
    $this->actingAs($pembina)->post(route('dashboard.laporan.template.store'), [
        'nama' => 'Template Ilegal',
        'kategori' => 'Laporan Kegiatan',
        'berkas' => $v1File,
    ])->assertForbidden();

    // Sekretaris upload v1
    $this->actingAs($sekretaris)->post(route('dashboard.laporan.template.store'), [
        'nama' => 'Template LPJ Kegiatan',
        'kategori' => 'Laporan Kegiatan',
        'berkas' => $v1File,
    ])->assertRedirect()->assertSessionHasNoErrors();

    $template = TemplateLaporan::with('versions')->firstOrFail();
    $v1 = $template->versions->firstOrFail();

    // Sekretaris upload v2
    $this->actingAs($sekretaris)->post(route('dashboard.laporan.template.versi.store', $template->id), [
        'catatan_versi' => 'Revisi format tanda tangan',
        'berkas' => $v2File,
    ])->assertRedirect();

    expect($template->fresh()->activeVersion->versi)->toBe(2);

    // Sekretaris kembalikan ke v1
    $this->actingAs($sekretaris)->post(route('dashboard.laporan.template.versi.activate', [$template->id, $v1->id]))->assertRedirect();
    expect($template->fresh()->activeVersion->versi)->toBe(1);

    // Pembina dapat mengunduh template aktif dari storage privat
    $this->actingAs($pembina)->get(route('dashboard.laporan.template.download', $template->id))->assertOk();
    // Anggota tetap ditolak mengunduh
    $this->actingAs($anggota)->get(route('dashboard.laporan.template.download', $template->id))->assertForbidden();
});

test('keuangan kas anggota: simpan massal auto-sync pemasukan, bayar beberapa minggu, dan isolasi privasi anggota', function () {
    $bendahara = makeRoleUser(Role::Pengurus, ['divisi' => 'Inti', 'jabatan' => 'Bendahara']);
    $pengurusBiasa = makeRoleUser(Role::Pengurus, ['divisi' => 'Media', 'jabatan' => 'Anggota Divisi']);
    $anggotaAktif = makeRoleUser(Role::Anggota, ['jabatan' => 'Anggota', 'status' => 'aktif']);
    $demisioner = makeRoleUser(Role::Anggota, ['jabatan' => 'Anggota', 'status' => 'lengser']);

    // Akses awal memicu pembuatan pengaturan & minggu Sabtu otomatis
    $res = $this->actingAs($bendahara)->get(route('dashboard.keuangan'))->assertOk();
    $props = $res->viewData('page')['props'];
    $periodeId = $props['selectedMinggu']['id'];
    $checklistUserIds = collect($props['checklist'])->pluck('user_id')->all();

    // Demisioner tidak masuk daftar tagihan kas
    expect($checklistUserIds)->toContain($anggotaAktif->id)->not->toContain($demisioner->id);

    // Pengurus biasa tidak boleh simpan kas massal
    $this->actingAs($pengurusBiasa)->post(route('dashboard.keuangan.kas.bulk'), [
        'periode_kas_id' => $periodeId,
        'items' => [['user_id' => $anggotaAktif->id, 'nominal_bayar' => 5000]],
    ])->assertForbidden();

    // Bendahara simpan massal (lunas + sebagian) -> pemasukan Kas Anggota otomatis tersinkron tanpa ganda
    $this->actingAs($bendahara)->post(route('dashboard.keuangan.kas.bulk'), [
        'periode_kas_id' => $periodeId,
        'items' => [
            ['user_id' => $anggotaAktif->id, 'nominal_bayar' => 5000],
            ['user_id' => $pengurusBiasa->id, 'nominal_bayar' => 2000],
        ],
    ])->assertRedirect();

    expect(PembayaranKas::where('periode_kas_id', $periodeId)->where('user_id', $anggotaAktif->id)->first()->status)->toBe('lunas');
    expect(PembayaranKas::where('periode_kas_id', $periodeId)->where('user_id', $pengurusBiasa->id)->first()->status)->toBe('sebagian');
    expect(PemasukanKas::where('periode_kas_id', $periodeId)->where('is_otomatis', true)->value('nominal'))->toBe(7000);

    // Bayar beberapa minggu (3 minggu tambahan setelah minggu ini yang sudah lunas -> total 4 minggu lunas)
    $this->actingAs($bendahara)->post(route('dashboard.keuangan.kas.advance'), [
        'user_id' => $anggotaAktif->id,
        'jumlah_minggu' => 3,
        'nominal_per_minggu' => 5000,
    ])->assertRedirect();
    expect(PembayaranKas::where('user_id', $anggotaAktif->id)->where('status', 'lunas')->count())->toBe(4);

    // Pemasukan manual menolak sumber "Kas Anggota" agar tidak ganda
    $this->actingAs($bendahara)->post(route('dashboard.keuangan.pemasukan.store'), [
        'sumber' => 'Kas Anggota',
        'nominal' => 10000,
        'tanggal' => now()->toDateString(),
    ])->assertSessionHasErrors(['sumber']);

    // Pemasukan manual dari Sekolah berhasil
    $this->actingAs($bendahara)->post(route('dashboard.keuangan.pemasukan.store'), [
        'sumber' => 'Sekolah',
        'nominal' => 150000,
        'tanggal' => now()->toDateString(),
        'catatan' => 'Dana operasional',
    ])->assertRedirect();

    // Anggota biasa HANYA melihat kas pribadinya sendiri (tidak ada checklist / rekapMatrix orang lain)
    $anggotaRes = $this->actingAs($anggotaAktif)->get(route('dashboard.keuangan'))->assertOk();
    $anggotaProps = $anggotaRes->viewData('page')['props'];
    expect($anggotaProps['mode'])->toBe('anggota');
    expect($anggotaProps)->not->toHaveKey('checklist');
    expect($anggotaProps)->not->toHaveKey('rekapMatrix');

    // Ekspor PDF & Excel berhasil untuk Bendahara, ditolak untuk Anggota
    $this->actingAs($bendahara)->get(route('dashboard.keuangan.kas.export-pdf'))->assertOk();
    $this->actingAs($bendahara)->get(route('dashboard.keuangan.kas.export-excel'))->assertOk();
    $this->actingAs($anggotaAktif)->get(route('dashboard.keuangan.kas.export-pdf'))->assertForbidden();
});
