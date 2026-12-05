<?php

use App\Enums\Role;
use App\Enums\StatusPendaftaran;
use App\Models\AnggotaProfile;
use App\Models\PendaftaranCalonAnggota;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

test('tamu tidak dapat mengakses halaman kredensial anggota', function () {
    $this->get(route('dashboard.kredensial'))->assertRedirect('/login');
    $this->get(route('dashboard.kredensial.export-excel'))->assertRedirect('/login');
    $this->get(route('dashboard.kredensial.export-pdf'))->assertRedirect('/login');
});

test('anggota biasa tidak dapat mengakses halaman kredensial anggota', function () {
    $anggota = User::factory()->create(['role' => Role::Anggota]);

    $this->actingAs($anggota)
        ->get(route('dashboard.kredensial'))
        ->assertForbidden();
});

test('admin dapat mengakses halaman kredensial anggota dan mengekspor excel serta pdf', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    $this->actingAs($admin)
        ->get(route('dashboard.kredensial'))
        ->assertOk();

    $this->actingAs($admin)
        ->get(route('dashboard.kredensial.export-excel'))
        ->assertOk()
        ->assertHeader('content-type', 'text/csv; charset=UTF-8');

    $this->actingAs($admin)
        ->get(route('dashboard.kredensial.export-pdf'))
        ->assertOk();
});

test('pengurus dengan jabatan berwenang (ketua, sekretaris, bendahara) dapat mengakses kredensial', function () {
    $pengurus = User::factory()->create(['role' => Role::Pengurus]);
    AnggotaProfile::create([
        'user_id' => $pengurus->id,
        'kelas' => 'XII-RPL',
        'jabatan' => 'sekretaris',
        'divisi' => 'Sekretariat',
        'status' => 'aktif',
    ]);

    $this->actingAs($pengurus)
        ->get(route('dashboard.kredensial'))
        ->assertOk();

    $this->actingAs($pengurus)
        ->get(route('dashboard.kredensial.export-excel'))
        ->assertOk();
});

test('pendaftaran calon anggota baru tidak langsung diberi akun dan status menunggu konfirmasi', function () {
    $response = $this->post(route('pendaftaran.store'), [
        'nama_lengkap' => 'Muhammad Rizky Pratama',
        'no_hp' => '081234567891',
        'kelas' => 'X-RPL 2',
        'jurusan' => 'Rekayasa Perangkat Lunak',
        'alasan_gabung' => 'Ingin belajar riset mikrokontroler dan IoT bersama FKTP',
    ]);

    $response->assertRedirect(route('pendaftaran.index'));

    $pendaftaran = PendaftaranCalonAnggota::where('nama_lengkap', 'Muhammad Rizky Pratama')->first();
    expect($pendaftaran)->not->toBeNull();
    expect($pendaftaran->username_otomatis)->toBeNull();
    expect($pendaftaran->password_otomatis)->toBeNull();
    expect($pendaftaran->user_id)->toBeNull();
    expect($pendaftaran->status)->toBe(StatusPendaftaran::MenungguKonfirmasi);
});

test('pengurus berwenang dapat menyetujui pendaftaran dan akun user langsung dibuat otomatis', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    $pendaftaran = PendaftaranCalonAnggota::create([
        'nama_lengkap' => 'Siti Nurhaliza',
        'no_hp' => '089876543210',
        'kelas' => 'X-MIPA 1',
        'jurusan' => 'MIPA',
        'alasan_gabung' => 'Minat di divisi multimedia',
        'status' => StatusPendaftaran::MenungguKonfirmasi,
    ]);

    $response = $this->actingAs($admin)
        ->post(route('dashboard.kredensial.konfirmasi', $pendaftaran->id), [
            'aksi' => 'terima',
            'catatan' => 'Lolos seleksi administrasi',
        ]);

    $response->assertSessionHas('success');

    $pendaftaranFresh = $pendaftaran->fresh();
    expect($pendaftaranFresh->status)->toBe(StatusPendaftaran::Diterima);
    expect($pendaftaranFresh->user_id)->not->toBeNull();
    expect($pendaftaranFresh->username_otomatis)->not->toBeNull();
    expect($pendaftaranFresh->password_otomatis)->not->toBeNull();

    $newUser = User::find($pendaftaranFresh->user_id);
    expect($newUser)->not->toBeNull();
    expect($newUser->name)->toBe('Siti Nurhaliza');
    expect($newUser->username)->toBe($pendaftaranFresh->username_otomatis);
    expect($newUser->role)->toBe(Role::Anggota);
    expect($newUser->anggotaProfile)->not->toBeNull();
    expect($newUser->anggotaProfile->status)->toBe('aktif');
    expect(Hash::check($pendaftaranFresh->password_otomatis, $newUser->password))->toBeTrue();

    // Pastikan user baru dapat langsung login menggunakan username dan password awal
    auth()->logout();

    $loginResponse = $this->post(route('login'), [
        'email' => $newUser->username, // LoginRequest mendukung email/username
        'password' => $pendaftaranFresh->password_otomatis,
    ]);

    $loginResponse->assertRedirect(route('dashboard'));
    $this->assertAuthenticatedAs($newUser);
});
