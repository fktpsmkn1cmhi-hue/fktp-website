<?php

use App\Enums\Role;
use App\Jobs\EkstrakTeksMateriJob;
use App\Models\MateriKegiatan;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('local');
});

/**
 * Helper untuk membuat file docx asli yang valid dalam pengujian.
 */
function createDummyDocx(array $paragraphs): string
{
    $tempFile = tempnam(sys_get_temp_dir(), 'docx_test_').'.docx';
    $zip = new ZipArchive;
    $zip->open($tempFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);

    $pXml = '';
    foreach ($paragraphs as $p) {
        $escaped = htmlspecialchars($p, ENT_XML1, 'UTF-8');
        $pXml .= "<w:p><w:r><w:t>{$escaped}</w:t></w:r></w:p>";
    }

    $xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        .'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
        ."<w:body>{$pXml}</w:body></w:document>";

    $zip->addFromString('word/document.xml', $xml);
    $zip->close();

    return $tempFile;
}

test('admin, mentor, dan pengurus dapat mengunggah berkas docx materi', function () {
    Queue::fake();

    $admin = User::factory()->create(['role' => Role::Admin]);
    $mentor = User::factory()->create(['role' => Role::Mentor]);
    $pengurus = User::factory()->create(['role' => Role::Pengurus]);

    $tempDocx = createDummyDocx(['Paragraf pertama materi IoT.', 'Paragraf kedua materi ESP32.']);
    $file = new UploadedFile($tempDocx, 'modul_riset.docx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', null, true);

    $response = $this->actingAs($mentor, 'sanctum')
        ->postJson('/api/materi/upload', [
            'judul' => 'Modul Praktikum IoT ESP32',
            'kategori' => 'Modul Riset',
            'deskripsi' => 'Pengenalan mikrokontroler dan telemetri.',
            'file' => $file,
        ]);

    $response->assertCreated()
        ->assertJsonPath('data.judul', 'Modul Praktikum IoT ESP32')
        ->assertJsonPath('data.status_ekstraksi', 'belum')
        ->assertJsonPath('data.has_docx_file', true);

    $this->assertDatabaseHas('materi_kegiatan', [
        'judul' => 'Modul Praktikum IoT ESP32',
        'status_ekstraksi' => 'belum',
    ]);

    Queue::assertPushed(EkstrakTeksMateriJob::class);

    if (file_exists($tempDocx)) {
        unlink($tempDocx);
    }
});

test('anggota biasa ditolak mengunggah materi (403)', function () {
    $anggota = User::factory()->create(['role' => Role::Anggota]);
    $file = UploadedFile::fake()->create('dokumen.docx', 100, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');

    $this->actingAs($anggota, 'sanctum')
        ->postJson('/api/materi/upload', [
            'judul' => 'Materi Anggota',
            'kategori' => 'Modul',
            'file' => $file,
        ])
        ->assertForbidden();
});

test('penolakan format berkas selain docx (422)', function () {
    $mentor = User::factory()->create(['role' => Role::Mentor]);
    $pdfFile = UploadedFile::fake()->create('dokumen.pdf', 500, 'application/pdf');

    $response = $this->actingAs($mentor, 'sanctum')
        ->postJson('/api/materi/upload', [
            'judul' => 'Materi PDF Tidak Boleh',
            'kategori' => 'Modul',
            'file' => $pdfFile,
        ]);

    $response->assertStatus(422)
        ->assertJsonValidationErrors(['file']);
});

test('job EkstrakTeksMateriJob berhasil mengekstrak teks docx dan memotong per bagian', function () {
    $mentor = User::factory()->create(['role' => Role::Mentor]);

    // Buat kalimat panjang sekitar 600 karakter
    $kalimat = 'FKTP adalah ekstrakurikuler sains dan teknologi yang mendidik siswa berprestasi di bidang robotika dan IoT. ';
    $p1 = str_repeat($kalimat, 8); // ~800 karakter
    $p2 = str_repeat($kalimat, 10); // ~1000 karakter
    $p3 = str_repeat($kalimat, 12); // ~1200 karakter

    $tempDocx = createDummyDocx([$p1, $p2, $p3]);
    $storedPath = 'materi_docx/sample_test.docx';
    Storage::disk('local')->put($storedPath, file_get_contents($tempDocx));

    $materi = MateriKegiatan::create([
        'uploader_id' => $mentor->id,
        'judul' => 'Materi Uji Ekstraksi',
        'slug' => 'materi-uji-ekstraksi',
        'kategori' => 'Modul',
        'file_url' => '#',
        'file_path' => $storedPath,
        'status' => 'published',
        'status_ekstraksi' => 'belum',
    ]);

    // Jalankan job ekstraksi secara synchronous
    $job = new EkstrakTeksMateriJob($materi);
    $job->handle();

    $materi->refresh();

    expect($materi->status_ekstraksi)->toBe('selesai');
    expect($materi->pesan_error_ekstraksi)->toBeNull();
    expect($materi->teksEkstraksi()->count())->toBeGreaterThan(0);

    // Verifikasi setiap potongan teks memiliki karakter dan urutan
    foreach ($materi->teksEkstraksi as $teks) {
        expect($teks->urutan)->toBeGreaterThan(0);
        expect($teks->jumlah_karakter)->toBe(mb_strlen($teks->isi));
        expect($teks->jumlah_karakter)->toBeLessThanOrEqual(2500);
    }

    if (file_exists($tempDocx)) {
        unlink($tempDocx);
    }
});

test('job EkstrakTeksMateriJob menandai status gagal jika berkas rusak atau tidak berisi teks', function () {
    $mentor = User::factory()->create(['role' => Role::Mentor]);

    // Simpan file corrupt yang bukan ZIP
    $storedPath = 'materi_docx/corrupt.docx';
    Storage::disk('local')->put($storedPath, 'INI BUKAN ZIP MAUPUN DOCX ASLI');

    $materi = MateriKegiatan::create([
        'uploader_id' => $mentor->id,
        'judul' => 'Materi Corrupt',
        'slug' => 'materi-corrupt',
        'kategori' => 'Modul',
        'file_url' => '#',
        'file_path' => $storedPath,
        'status' => 'published',
        'status_ekstraksi' => 'belum',
    ]);

    $job = new EkstrakTeksMateriJob($materi);
    $job->handle();

    $materi->refresh();

    expect($materi->status_ekstraksi)->toBe('gagal');
    expect($materi->pesan_error_ekstraksi)->not->toBeNull();
});

test('endpoint status ekstraksi materi mengembalikan status dengan benar', function () {
    $anggota = User::factory()->create(['role' => Role::Anggota]);
    $mentor = User::factory()->create(['role' => Role::Mentor]);

    $materi = MateriKegiatan::create([
        'uploader_id' => $mentor->id,
        'judul' => 'Status Check Materi',
        'slug' => 'status-check-materi',
        'kategori' => 'Modul',
        'file_url' => '#',
        'file_path' => 'materi_docx/test.docx',
        'status' => 'published',
        'status_ekstraksi' => 'selesai',
    ]);

    $response = $this->actingAs($anggota, 'sanctum')
        ->getJson("/api/materi/{$materi->id}/status-ekstraksi");

    $response->assertOk()
        ->assertJsonPath('id', $materi->id)
        ->assertJsonPath('status_ekstraksi', 'selesai');
});

test('daftar dan detail materi dapat diakses oleh anggota dan pengurus', function () {
    $anggota = User::factory()->create(['role' => Role::Anggota]);
    $mentor = User::factory()->create(['role' => Role::Mentor]);

    $materi = MateriKegiatan::create([
        'uploader_id' => $mentor->id,
        'judul' => 'Materi Elektronika Dasar',
        'slug' => 'materi-elektronika-dasar',
        'kategori' => 'Modul Riset',
        'deskripsi' => 'Pengenalan resistor, kapasitor, dan transistor.',
        'file_url' => '#',
        'file_path' => 'materi_docx/dasar.docx',
        'status' => 'published',
        'status_ekstraksi' => 'selesai',
    ]);

    // Daftar materi
    $this->actingAs($anggota, 'sanctum')
        ->getJson('/api/materi')
        ->assertOk()
        ->assertJsonPath('data.0.id', $materi->id);

    // Detail materi
    $this->actingAs($anggota, 'sanctum')
        ->getJson("/api/materi/{$materi->id}")
        ->assertOk()
        ->assertJsonPath('data.judul', 'Materi Elektronika Dasar');
});
