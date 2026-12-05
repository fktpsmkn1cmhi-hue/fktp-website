<?php

namespace Tests\Feature;

use App\Enums\Role;
use App\Enums\StatusAbsensi;
use App\Enums\StatusKegiatan;
use App\Models\AbsensiKegiatan;
use App\Models\AnggotaProfile;
use App\Models\JatahPemakaianAgen;
use App\Models\KategoriKegiatan;
use App\Models\Kegiatan;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AgenDrafPesanPasifTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    private User $mentor;

    private User $pengurus;

    private User $anggota;

    private User $anggotaAktif;

    private User $anggotaPasif;

    private User $anggotaBerisiko;

    protected function setUp(): void
    {
        parent::setUp();

        $this->admin = User::factory()->create([
            'name' => 'Admin FKTP',
            'role' => Role::Admin,
        ]);

        $this->mentor = User::factory()->create([
            'name' => 'Pembina FKTP',
            'role' => Role::Mentor,
        ]);

        $this->pengurus = User::factory()->create([
            'name' => 'Ketua Pengurus',
            'role' => Role::Pengurus,
        ]);
        AnggotaProfile::create([
            'user_id' => $this->pengurus->id,
            'status' => 'aktif',
            'jabatan' => 'Ketua',
            'divisi' => 'Pendidikan',
            'kelas' => 'XII MIPA 1',
            'jurusan' => 'MIPA',
        ]);

        $this->anggota = User::factory()->create([
            'name' => 'Anggota Biasa',
            'role' => Role::Anggota,
        ]);

        $kategori = KategoriKegiatan::firstOrCreate(
            ['slug' => 'kumpul-rutin'],
            ['nama' => 'Kumpul Rutin']
        );

        // Buat 5 kegiatan terakhir
        $kegiatanList = [];
        for ($i = 5; $i >= 1; $i--) {
            $tgl = Carbon::now()->subDays($i * 7)->toDateString();
            $kegiatanList[] = Kegiatan::create([
                'kategori_id' => $kategori->id,
                'nama_kegiatan' => "Kumpul Rutin Pekan {$i}",
                'slug' => "kumpul-rutin-pekan-{$i}-".uniqid(),
                'deskripsi' => "Deskripsi {$i}",
                'tujuan' => "Tujuan {$i}",
                'lokasi' => 'Lab Komputer',
                'tipe_lokasi' => 'offline',
                'tanggal_mulai' => $tgl,
                'tanggal_selesai' => $tgl,
                'waktu_mulai' => '08:00:00',
                'waktu_selesai' => '11:00:00',
                'status' => StatusKegiatan::Selesai,
            ]);
        }

        // Anggota 1: Aktif (hadir 5 dari 5)
        $this->anggotaAktif = User::factory()->create([
            'name' => 'Dwi Santoso',
            'role' => Role::Anggota,
        ]);
        AnggotaProfile::create([
            'user_id' => $this->anggotaAktif->id,
            'status' => 'aktif',
            'kelas' => 'X-1',
            'jurusan' => 'RPL',
        ]);
        foreach ($kegiatanList as $keg) {
            AbsensiKegiatan::create([
                'kegiatan_id' => $keg->id,
                'user_id' => $this->anggotaAktif->id,
                'status' => StatusAbsensi::Hadir,
                'metode' => 'mandiri',
                'waktu_absen' => Carbon::now('Asia/Jakarta'),
            ]);
        }

        // Anggota 2: Pasif (hadir 0 dari 5 -> alpa 5)
        $this->anggotaPasif = User::factory()->create([
            'name' => 'Fajar Pratama',
            'role' => Role::Anggota,
        ]);
        AnggotaProfile::create([
            'user_id' => $this->anggotaPasif->id,
            'status' => 'aktif',
            'kelas' => 'XI-2',
            'jurusan' => 'TKJ',
        ]);

        // Anggota 3: Berisiko Pasif (hadir 3 dari 5, alpa 2)
        $this->anggotaBerisiko = User::factory()->create([
            'name' => 'Gita Permata',
            'role' => Role::Anggota,
        ]);
        AnggotaProfile::create([
            'user_id' => $this->anggotaBerisiko->id,
            'status' => 'aktif',
            'kelas' => 'X-3',
            'jurusan' => 'DKV',
        ]);
        AbsensiKegiatan::create([
            'kegiatan_id' => $kegiatanList[0]->id,
            'user_id' => $this->anggotaBerisiko->id,
            'status' => StatusAbsensi::Hadir,
            'metode' => 'mandiri',
            'waktu_absen' => Carbon::now('Asia/Jakarta'),
        ]);
        AbsensiKegiatan::create([
            'kegiatan_id' => $kegiatanList[1]->id,
            'user_id' => $this->anggotaBerisiko->id,
            'status' => StatusAbsensi::Hadir,
            'metode' => 'mandiri',
            'waktu_absen' => Carbon::now('Asia/Jakarta'),
        ]);
        AbsensiKegiatan::create([
            'kegiatan_id' => $kegiatanList[2]->id,
            'user_id' => $this->anggotaBerisiko->id,
            'status' => StatusAbsensi::Hadir,
            'metode' => 'mandiri',
            'waktu_absen' => Carbon::now('Asia/Jakarta'),
        ]);
    }

    public function test_anggota_biasa_ditolak_403(): void
    {
        $response = $this->actingAs($this->anggota, 'sanctum')
            ->postJson('/api/agen/draf-pesan-pasif', [
                'user_id' => $this->anggotaPasif->id,
            ]);

        $response->assertStatus(403);
    }

    public function test_validasi_user_id_wajib_dan_harus_valid(): void
    {
        $response = $this->actingAs($this->mentor, 'sanctum')
            ->postJson('/api/agen/draf-pesan-pasif', []);

        $response->assertStatus(422)
            ->assertJsonValidationErrors(['user_id']);

        $responseInvalid = $this->actingAs($this->mentor, 'sanctum')
            ->postJson('/api/agen/draf-pesan-pasif', [
                'user_id' => 999999,
            ]);

        $responseInvalid->assertStatus(422)
            ->assertJsonValidationErrors(['user_id']);
    }

    public function test_anggota_yang_berstatus_aktif_ditolak_422(): void
    {
        Http::fake();

        $response = $this->actingAs($this->mentor, 'sanctum')
            ->postJson('/api/agen/draf-pesan-pasif', [
                'user_id' => $this->anggotaAktif->id,
            ]);

        $response->assertStatus(422)
            ->assertJson([
                'status_keaktifan' => 'aktif',
            ]);

        expect($response->json('message'))->toContain('berstatus aktif');

        // Pastikan Gemini TIDAK dipanggil sama sekali
        Http::assertNothingSent();
    }

    public function test_mentor_berhasil_membuat_draf_pesan_untuk_anggota_pasif(): void
    {
        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => 'Halo Fajar! Gimana kabarnya? Semoga selalu sehat ya. Di FKTP kangen banget nih sama kehadiran kamu di kumpul-kumpul kemarin. Kalau lagi ada kendala tugas atau hal lain, santai aja kabarin ya. Kami selalu terbuka. Ditunggu di kumpul pekan depan ya! 😊'],
                            ],
                        ],
                    ],
                ],
                'usageMetadata' => [
                    'promptTokenCount' => 120,
                    'candidatesTokenCount' => 70,
                    'totalTokenCount' => 190,
                ],
            ], 200),
        ]);

        $response = $this->actingAs($this->mentor, 'sanctum')
            ->postJson('/api/agen/draf-pesan-pasif', [
                'user_id' => $this->anggotaPasif->id,
                'catatan_tambahan' => 'Pekan depan ada sharing santai tentang pembuatan portofolio.',
            ]);

        $response->assertOk()
            ->assertJsonStructure([
                'message',
                'data' => [
                    'target_user' => ['id', 'name', 'kelas', 'jurusan'],
                    'status_keaktifan',
                    'kehadiran' => ['total', 'hadir', 'izin', 'sakit', 'alpa', 'persentase'],
                    'draf_pesan',
                    'sisa_jatah',
                    'token_usage',
                ],
            ]);

        expect($response->json('data.target_user.name'))->toBe('Fajar Pratama')
            ->and($response->json('data.status_keaktifan'))->toBe('pasif')
            ->and($response->json('data.kehadiran.hadir'))->toBe(0)
            ->and($response->json('data.kehadiran.alpa'))->toBe(5)
            ->and($response->json('data.draf_pesan'))->toContain('Halo Fajar');

        // Pastikan prompt ke Gemini mengandung nama target dan catatan tambahan
        Http::assertSent(function ($request) {
            $text = $request->data()['contents'][0]['parts'][0]['text'];

            return str_contains($text, 'Fajar Pratama')
                && str_contains($text, 'XI-2')
                && str_contains($text, 'portofolio');
        });

        // Verifikasi jatah pemakaian tercatat
        $todayStr = Carbon::now('Asia/Jakarta')->toDateString();
        $terpakai = JatahPemakaianAgen::where('user_id', $this->mentor->id)
            ->where('jenis_fitur', 'draf_pesan')
            ->whereDate('tanggal', $todayStr)
            ->value('jumlah_pemakaian');

        expect($terpakai)->toBe(1);
    }

    public function test_pengurus_dapat_membuat_draf_pesan_untuk_anggota_berisiko_pasif(): void
    {
        Http::fake([
            'https://generativelanguage.googleapis.com/*' => Http::response([
                'candidates' => [
                    [
                        'content' => [
                            'parts' => [
                                ['text' => 'Hai Gita! Apa kabar? Semoga lancar ya sekolahnya. Kemarin sempat terlewat ya beberapa kumpul kita. Nanti kalau ada waktu luang, gabung lagi ya di kumpul berikutnya!'],
                            ],
                        ],
                    ],
                ],
                'usageMetadata' => ['totalTokenCount' => 60],
            ], 200),
        ]);

        $response = $this->actingAs($this->pengurus, 'sanctum')
            ->postJson('/api/agen/draf-pesan-pasif', [
                'user_id' => $this->anggotaBerisiko->id,
            ]);

        $response->assertOk()
            ->assertJson([
                'data' => [
                    'status_keaktifan' => 'berisiko_pasif',
                ],
            ]);
    }

    public function test_draf_pesan_ditolak_429_jika_jatah_habis_tanpa_memanggil_gemini(): void
    {
        Http::fake();

        $fitur = 'draf_pesan';
        $limit = config("agen.limits.{$fitur}", 10);
        $today = Carbon::now('Asia/Jakarta')->toDateString();

        JatahPemakaianAgen::create([
            'user_id' => $this->mentor->id,
            'jenis_fitur' => $fitur,
            'tanggal' => $today,
            'jumlah_pemakaian' => $limit,
        ]);

        $response = $this->actingAs($this->mentor, 'sanctum')
            ->postJson('/api/agen/draf-pesan-pasif', [
                'user_id' => $this->anggotaPasif->id,
            ]);

        $response->assertStatus(429)
            ->assertJson([
                'message' => 'Batas pemakaian harian untuk fitur "Draf Pesan Anggota Pasif" telah tercapai. Jatah akan direset besok.',
                'jenis_fitur' => $fitur,
                'sisa_jatah' => 0,
            ]);

        Http::assertNothingSent();
    }
}
