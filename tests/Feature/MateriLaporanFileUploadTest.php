<?php

use App\Enums\Role;
use App\Models\AnggotaProfile;
use App\Models\KategoriKegiatan;
use App\Models\Kegiatan;
use App\Models\LaporanKegiatan;
use App\Models\MateriKegiatan;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
});

test('admin atau mentor dapat mengunggah materi berkas docx dan excel', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    // 1. Upload file DOCX
    $docxFile = UploadedFile::fake()->create('modul_robotika.docx', 100, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

    $responseDocx = $this->actingAs($admin)
        ->post(route('dashboard.materi.store'), [
            'judul' => 'Modul Robotika Dasar DOCX',
            'kategori' => 'Modul Riset',
            'deskripsi' => 'Panduan lengkap format docx',
            'berkas' => $docxFile,
        ]);

    $responseDocx->assertRedirect();
    $responseDocx->assertSessionHas('success');

    $materiDocx = MateriKegiatan::where('judul', 'Modul Robotika Dasar DOCX')->first();
    expect($materiDocx)->not->toBeNull();
    expect($materiDocx->file_path)->not->toBeNull();
    expect($materiDocx->file_url)->toContain('/storage/');
    expect(Storage::disk('public')->exists($materiDocx->file_path))->toBeTrue();

    // 2. Upload file XLSX
    $xlsxFile = UploadedFile::fake()->create('jadwal_riset.xlsx', 150, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    $responseXlsx = $this->actingAs($admin)
        ->post(route('dashboard.materi.store'), [
            'judul' => 'Jadwal Riset dan Komponen Excel',
            'kategori' => 'Modul Riset',
            'deskripsi' => 'Tabel spreadsheet komponen',
            'berkas' => $xlsxFile,
        ]);

    $responseXlsx->assertRedirect();
    $responseXlsx->assertSessionHas('success');

    $materiXlsx = MateriKegiatan::where('judul', 'Jadwal Riset dan Komponen Excel')->first();
    expect($materiXlsx)->not->toBeNull();
    expect($materiXlsx->file_path)->not->toBeNull();
    expect($materiXlsx->file_url)->toContain('/storage/');
    expect(Storage::disk('public')->exists($materiXlsx->file_path))->toBeTrue();
});

test('admin dapat memperbarui materi dengan berkas dokumen baru', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    $materi = MateriKegiatan::create([
        'uploader_id' => $admin->id,
        'judul' => 'Materi Awal',
        'slug' => 'materi-awal',
        'kategori' => 'Modul Riset',
        'file_url' => '#',
    ]);

    $newFile = UploadedFile::fake()->create('revisi_materi.docx', 200, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

    $response = $this->actingAs($admin)
        ->post(route('dashboard.materi.update', $materi->id), [
            'judul' => 'Materi Awal Direvisi',
            'kategori' => 'Modul Riset',
            'berkas' => $newFile,
        ]);

    $response->assertRedirect();
    $response->assertSessionHas('success');

    $materi->refresh();
    expect($materi->judul)->toBe('Materi Awal Direvisi');
    expect($materi->file_path)->not->toBeNull();
    expect($materi->file_url)->toContain('/storage/');
    expect(Storage::disk('public')->exists($materi->file_path))->toBeTrue();
});

function createTestKegiatan(): Kegiatan
{
    $kategori = KategoriKegiatan::firstOrCreate(
        ['slug' => 'kumpul-rutin'],
        ['nama' => 'Kumpul Rutin', 'deskripsi' => 'Kumpul mingguan']
    );

    return Kegiatan::create([
        'kategori_id' => $kategori->id,
        'nama_kegiatan' => 'Kumpul Rutin Uji Dokumen',
        'slug' => 'kumpul-rutin-uji-'.uniqid(),
        'deskripsi' => 'Uji dokumen',
        'lokasi' => 'Lab Komputer',
        'tipe_lokasi' => 'offline',
        'tanggal_mulai' => now()->format('Y-m-d'),
        'tanggal_selesai' => now()->format('Y-m-d'),
        'waktu_mulai' => '08:00:00',
        'waktu_selesai' => '10:00:00',
        'kuota_peserta' => 30,
        'is_public' => false,
        'status' => 'direncanakan',
    ]);
}

test('mentor tidak dapat mengunggah laporan kegiatan namun sekretaris atau admin dapat mengunggah ke penyimpanan privat', function () {
    Storage::fake('local');
    $mentor = User::factory()->create(['role' => Role::Mentor]);
    $sekretaris = User::factory()->create(['role' => Role::Pengurus]);
    AnggotaProfile::create([
        'user_id' => $sekretaris->id,
        'kelas' => 'A',
        'jurusan' => 'RPL',
        'jabatan' => 'Sekretaris',
        'divisi' => 'Inti',
        'angkatan' => 'Angkatan 1 (@51)',
        'angkatan_fktp' => 1,
        'angkatan_sekolah' => 51,
        'tahun_angkatan' => 2026,
    ]);
    $kegiatan = createTestKegiatan();

    $docxLaporan = UploadedFile::fake()->create('lpj_kegiatan.docx', 120, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

    // 1. Mentor mencoba mengunggah laporan -> Ditolak (403 Forbidden)
    $responseMentor = $this->actingAs($mentor)
        ->post(route('dashboard.laporan.store'), [
            'nama_kegiatan' => 'Kumpul Rutin Oleh Mentor',
            'kegiatan_id' => $kegiatan->id,
            'ringkasan_pelaksanaan' => 'Mencoba upload laporan sebagai mentor.',
            'total_hadir' => 25,
            'berkas' => $docxLaporan,
        ]);

    $responseMentor->assertForbidden();

    // 2. Sekretaris mengunggah Laporan DOCX dengan kegiatan_id -> Berhasil di storage privat
    $responseDocx = $this->actingAs($sekretaris)
        ->post(route('dashboard.laporan.store'), [
            'nama_kegiatan' => 'Kumpul Rutin Uji Dokumen',
            'kegiatan_id' => $kegiatan->id,
            'ringkasan_pelaksanaan' => 'Kegiatan berjalan lancar dengan lampiran Word LPJ.',
            'total_hadir' => 25,
            'berkas' => $docxLaporan,
        ]);

    $responseDocx->assertRedirect();
    $responseDocx->assertSessionHas('success');

    $laporanDocx = LaporanKegiatan::where('kegiatan_id', $kegiatan->id)->latest()->first();
    expect($laporanDocx)->not->toBeNull();
    expect($laporanDocx->nama_kegiatan)->toBe('Kumpul Rutin Uji Dokumen');
    expect($laporanDocx->private_file_path)->not->toBeNull();
    expect(Storage::disk('local')->exists($laporanDocx->private_file_path))->toBeTrue();

    // 3. Upload Laporan Excel tanpa kegiatan_id (nama kegiatan input langsung)
    $xlsxLaporan = UploadedFile::fake()->create('lpj_keuangan.xlsx', 180, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    $responseXlsx = $this->actingAs($sekretaris)
        ->post(route('dashboard.laporan.store'), [
            'nama_kegiatan' => 'Laporan Kas & Anggaran Divisi Riset',
            'ringkasan_pelaksanaan' => 'Laporan anggaran biaya dalam format Excel.',
            'total_hadir' => 20,
            'berkas' => $xlsxLaporan,
        ]);

    $responseXlsx->assertRedirect();
    $responseXlsx->assertSessionHas('success');

    $laporanXlsx = LaporanKegiatan::where('ringkasan_pelaksanaan', 'Laporan anggaran biaya dalam format Excel.')->first();
    expect($laporanXlsx)->not->toBeNull();
    expect($laporanXlsx->kegiatan_id)->toBeNull();
    expect($laporanXlsx->nama_kegiatan)->toBe('Laporan Kas & Anggaran Divisi Riset');
    expect($laporanXlsx->private_file_path)->not->toBeNull();
});

test('admin dapat memperbarui laporan dengan berkas baru', function () {
    Storage::fake('local');
    $admin = User::factory()->create(['role' => Role::Admin]);
    $kegiatan = createTestKegiatan();

    $laporan = LaporanKegiatan::create([
        'nama_kegiatan' => $kegiatan->nama_kegiatan,
        'kegiatan_id' => $kegiatan->id,
        'mentor_id' => $admin->id,
        'ringkasan_pelaksanaan' => 'Laporan awal tanpa berkas.',
        'total_hadir' => 15,
        'file_laporan_url' => null,
    ]);

    $newExcel = UploadedFile::fake()->create('rekap_keuangan.xlsx', 250, 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');

    $response = $this->actingAs($admin)
        ->post(route('dashboard.laporan.update', $laporan->id), [
            'nama_kegiatan' => 'Kumpul Rutin Uji Dokumen Direvisi',
            'kegiatan_id' => $kegiatan->id,
            'ringkasan_pelaksanaan' => 'Laporan diperbarui dengan berkas rekap Excel.',
            'total_hadir' => 15,
            'berkas' => $newExcel,
        ]);

    $response->assertRedirect();
    $response->assertSessionHas('success');

    $laporan->refresh();
    expect($laporan->nama_kegiatan)->toBe('Kumpul Rutin Uji Dokumen Direvisi');
    expect($laporan->ringkasan_pelaksanaan)->toBe('Laporan diperbarui dengan berkas rekap Excel.');
    expect($laporan->private_file_path)->not->toBeNull();
    expect(Storage::disk('local')->exists($laporan->private_file_path))->toBeTrue();
});

test('validasi menolak format file berkas yang tidak diizinkan pada materi dan laporan', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);
    $kegiatan = createTestKegiatan();

    $forbiddenFile = UploadedFile::fake()->create('malicious.exe', 50, 'application/x-msdownload');

    // Menolak pada materi
    $this->actingAs($admin)
        ->post(route('dashboard.materi.store'), [
            'judul' => 'Materi Berkas Terlarang',
            'kategori' => 'Modul Riset',
            'berkas' => $forbiddenFile,
        ])
        ->assertSessionHasErrors('berkas');

    // Menolak pada laporan
    $this->actingAs($admin)
        ->post(route('dashboard.laporan.store'), [
            'nama_kegiatan' => 'Kegiatan Terlarang',
            'kegiatan_id' => $kegiatan->id,
            'ringkasan_pelaksanaan' => 'Laporan dengan berkas tidak valid',
            'berkas' => $forbiddenFile,
        ])
        ->assertSessionHasErrors('berkas');
});

test('laporan dapat dipindahkan ke tong sampah, dipulihkan, dan dihapus permanen', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    $laporan = LaporanKegiatan::create([
        'nama_kegiatan' => 'Kegiatan Uji Hapus',
        'mentor_id' => $admin->id,
        'ringkasan_pelaksanaan' => 'Uji coba penghapusan laporan.',
        'total_hadir' => 10,
    ]);

    // 1. Soft delete (pindah ke tong sampah)
    $resDelete = $this->actingAs($admin)->delete(route('dashboard.laporan.destroy', $laporan->id));
    $resDelete->assertRedirect();
    expect($laporan->fresh()->trashed())->toBeTrue();

    // 2. Restore dari tong sampah
    $resRestore = $this->actingAs($admin)->post(route('dashboard.laporan.restore', $laporan->id));
    $resRestore->assertRedirect();
    expect($laporan->fresh()->trashed())->toBeFalse();

    // 3. Force delete (hapus permanen)
    $this->actingAs($admin)->delete(route('dashboard.laporan.destroy', $laporan->id));
    $resForce = $this->actingAs($admin)->delete(route('dashboard.laporan.force-delete', $laporan->id));
    $resForce->assertRedirect();
    expect(LaporanKegiatan::withTrashed()->find($laporan->id))->toBeNull();
});
