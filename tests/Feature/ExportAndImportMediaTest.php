<?php

use App\Enums\Role;
use App\Models\AnggotaProfile;
use App\Models\LaporanKegiatan;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    $this->admin = User::factory()->create([
        'role' => Role::Admin->value,
    ]);
});

test('admin dapat mengekspor data anggota ke excel dan pdf', function () {
    $member = User::factory()->create(['role' => Role::Anggota->value]);
    AnggotaProfile::create([
        'user_id' => $member->id,
        'kelas' => 'XII RPL 1',
        'jurusan' => 'RPL',
        'status' => 'aktif',
    ]);

    // Test Excel export
    $excelResponse = $this->actingAs($this->admin)->get(route('dashboard.anggota.export-excel'));
    $excelResponse->assertOk();
    $excelResponse->assertHeader('Content-Disposition');

    // Test PDF export
    $pdfResponse = $this->actingAs($this->admin)->get(route('dashboard.anggota.export-pdf'));
    $pdfResponse->assertOk();
    $pdfResponse->assertHeader('Content-Type', 'application/pdf');
    $pdfResponse->assertHeader('Content-Disposition');
});

test('admin dan pengurus inti dapat mengekspor data pengurus ke pdf', function () {
    $pengurus = User::factory()->create(['role' => Role::Pengurus->value]);
    AnggotaProfile::create([
        'user_id' => $pengurus->id,
        'kelas' => 'XI MIPA 1',
        'jurusan' => 'MIPA',
        'divisi' => 'Media',
        'jabatan' => 'Koordinator Divisi',
        'status' => 'aktif',
    ]);

    $pdfResponse = $this->actingAs($this->admin)->get(route('dashboard.pengurus.export-pdf'));
    $pdfResponse->assertOk();
    $pdfResponse->assertHeader('Content-Type', 'application/pdf');
});

test('admin dan pembina dapat mengekspor rekap laporan kegiatan ke pdf', function () {
    LaporanKegiatan::create([
        'nama_kegiatan' => 'Workshop Desain Grafis',
        'mentor_id' => $this->admin->id,
        'ringkasan_pelaksanaan' => 'Kegiatan berjalan lancar dan interaktif.',
        'total_hadir' => 35,
    ]);

    $pdfResponse = $this->actingAs($this->admin)->get(route('dashboard.laporan.export-pdf'));
    $pdfResponse->assertOk();
    $pdfResponse->assertHeader('Content-Type', 'application/pdf');
});

test('admin dapat mengunggah berkas foto dan video langsung ke dokumentasi internal', function () {
    Storage::fake('public');

    $foto = UploadedFile::fake()->image('kegiatan.jpg', 600, 400);
    $responseFoto = $this->actingAs($this->admin)->post(route('dashboard.dokumentasi.store'), [
        'judul' => 'Foto Dokumentasi Pelatihan',
        'berkas' => $foto,
        'caption' => 'Suasana saat pelatihan berlangsung',
        'is_public' => true,
    ]);

    $responseFoto->assertRedirect();
    $this->assertDatabaseHas('dokumentasi_kegiatan', [
        'judul' => 'Foto Dokumentasi Pelatihan',
        'tipe' => 'foto',
    ]);

    // Test video file upload
    $video = UploadedFile::fake()->create('rekap.mp4', 5000, 'video/mp4');
    $responseVideo = $this->actingAs($this->admin)->post(route('dashboard.dokumentasi.store'), [
        'judul' => 'Video Rekap Kegiatan',
        'berkas' => $video,
        'caption' => 'Video sorotan kegiatan',
        'is_public' => true,
    ]);

    $responseVideo->assertRedirect();
    $this->assertDatabaseHas('dokumentasi_kegiatan', [
        'judul' => 'Video Rekap Kegiatan',
        'tipe' => 'video',
    ]);
});

test('admin dapat mengunduh template docx berita', function () {
    $response = $this->actingAs($this->admin)->get(route('dashboard.berita.template-docx'));
    $response->assertOk();
    $response->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
});

test('admin dapat mengunduh template impor anggota csv dan docx', function () {
    $csvRes = $this->actingAs($this->admin)->get(route('dashboard.anggota.template', ['format' => 'csv']));
    $csvRes->assertOk();
    $csvRes->assertHeader('Content-Type', 'text/csv; charset=UTF-8');

    $docxRes = $this->actingAs($this->admin)->get(route('dashboard.anggota.template', ['format' => 'docx']));
    $docxRes->assertOk();
    $docxRes->assertHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
});

test('impor data anggota berhasil saat email dan no hp diisi tanda strip - atau kosong', function () {
    $csvContent = "\xEF\xBB\xBFNama Lengkap,Email,No. WhatsApp,Kelas,Jurusan,Divisi Minat,Minat Bakat\n"
        ."Siswa Satu,-,-,X-1,RPL,Media,Desain\n"
        ."Siswa Dua,-,-,X-2,TKJ,Pendidikan,Robotika\n";

    $file = UploadedFile::fake()->createWithContent('anggota_test.csv', $csvContent);

    $response = $this->actingAs($this->admin)->post(route('dashboard.anggota.import'), [
        'file' => $file,
    ]);

    $response->assertRedirect();
    $response->assertSessionHas('success');

    $this->assertDatabaseHas('users', [
        'name' => 'Siswa Satu',
        'email' => null,
        'no_hp' => null,
    ]);

    $this->assertDatabaseHas('users', [
        'name' => 'Siswa Dua',
        'email' => null,
        'no_hp' => null,
    ]);
});
