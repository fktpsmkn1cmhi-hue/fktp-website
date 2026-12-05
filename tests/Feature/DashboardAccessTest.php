<?php

use App\Enums\Role;
use App\Enums\StatusPendaftaran;
use App\Models\PendaftaranCalonAnggota;
use App\Models\User;

test('tamu belum login diarahkan ke halaman login', function () {
    $this->get('/dashboard')->assertRedirect('/login');
    $this->get('/admin/dashboard')->assertRedirect('/login');
    $this->get('/pengurus/dashboard')->assertRedirect('/login');
    $this->get('/mentor/dashboard')->assertRedirect('/login');
    $this->get('/anggota/dashboard')->assertRedirect('/login');
});

test('admin dapat mengakses dashboard admin dan dashboard utama dialihkan dengan benar', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    $this->actingAs($admin)
        ->get('/dashboard')
        ->assertRedirect(route('admin.dashboard'));

    $this->actingAs($admin)
        ->get(route('admin.dashboard'))
        ->assertOk();
});

test('pengurus dapat mengakses dashboard pengurus dan tidak dapat mengakses dashboard admin', function () {
    $pengurus = User::factory()->create(['role' => Role::Pengurus]);

    $this->actingAs($pengurus)
        ->get('/dashboard')
        ->assertRedirect(route('pengurus.dashboard'));

    $this->actingAs($pengurus)
        ->get(route('pengurus.dashboard'))
        ->assertOk();

    $this->actingAs($pengurus)
        ->get(route('admin.dashboard'))
        ->assertForbidden();
});

test('mentor dapat mengakses dashboard mentor dan tidak dapat mengakses dashboard admin', function () {
    $mentor = User::factory()->create(['role' => Role::Mentor]);

    $this->actingAs($mentor)
        ->get('/dashboard')
        ->assertRedirect(route('mentor.dashboard'));

    $this->actingAs($mentor)
        ->get(route('mentor.dashboard'))
        ->assertOk();

    $this->actingAs($mentor)
        ->get(route('admin.dashboard'))
        ->assertForbidden();
});

test('anggota dapat mengakses dashboard anggota dan tidak dapat mengakses dashboard admin', function () {
    $anggota = User::factory()->create(['role' => Role::Anggota]);

    $this->actingAs($anggota)
        ->get('/dashboard')
        ->assertRedirect(route('anggota.dashboard'));

    $this->actingAs($anggota)
        ->get(route('anggota.dashboard'))
        ->assertOk();

    $this->actingAs($anggota)
        ->get(route('admin.dashboard'))
        ->assertForbidden();
});

test('admin dapat mengonfirmasi pendaftaran calon anggota baru', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);
    $pendaftaran = PendaftaranCalonAnggota::create([
        'nama_lengkap' => 'Budi Santoso',
        'no_hp' => '081234567899',
        'email' => 'budi@example.com',
        'kelas' => 'X-RPL 1',
        'jurusan' => 'RPL',
        'alasan_gabung' => 'Tertarik riset teknologi',
        'status' => StatusPendaftaran::MenungguKonfirmasi,
    ]);

    $this->actingAs($admin)
        ->post(route('admin.pendaftaran.konfirmasi', $pendaftaran->id), [
            'aksi' => 'terima',
            'catatan' => 'Selamat bergabung',
        ])
        ->assertSessionHas('success');

    expect($pendaftaran->fresh()->status)->toBe(StatusPendaftaran::Diterima);
    expect($pendaftaran->fresh()->dikonfirmasi_oleh)->toBe($admin->id);
});
