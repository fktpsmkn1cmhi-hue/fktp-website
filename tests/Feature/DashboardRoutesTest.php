<?php

use App\Enums\Role;
use App\Models\User;

test('tamu tidak dapat mengakses rute internal dashboard', function () {
    $this->get(route('dashboard.laporan'))->assertRedirect('/login');
    $this->get(route('dashboard.materi'))->assertRedirect('/login');
    $this->get(route('dashboard.dokumentasi'))->assertRedirect('/login');
    $this->get(route('dashboard.berita'))->assertRedirect('/login');
    $this->get(route('dashboard.anggota'))->assertRedirect('/login');
    $this->get(route('dashboard.kumpul-rutin'))->assertRedirect('/login');
});

test('pengguna terotentikasi (admin) dapat mengakses seluruh rute internal dashboard', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    $this->actingAs($admin)->get(route('dashboard.laporan'))->assertOk();
    $this->actingAs($admin)->get(route('dashboard.materi'))->assertOk();
    $this->actingAs($admin)->get(route('dashboard.dokumentasi'))->assertOk();
    $this->actingAs($admin)->get(route('dashboard.berita'))->assertOk();
    $this->actingAs($admin)->get(route('dashboard.anggota'))->assertOk();
    $this->actingAs($admin)->get(route('dashboard.kumpul-rutin'))->assertOk();
});

test('pengguna terotentikasi (pengurus) dapat mengakses rute internal dashboard', function () {
    $pengurus = User::factory()->create(['role' => Role::Pengurus]);

    $this->actingAs($pengurus)->get(route('dashboard.laporan'))->assertOk();
    $this->actingAs($pengurus)->get(route('dashboard.materi'))->assertOk();
    $this->actingAs($pengurus)->get(route('dashboard.dokumentasi'))->assertOk();
    $this->actingAs($pengurus)->get(route('dashboard.berita'))->assertOk();
    $this->actingAs($pengurus)->get(route('dashboard.anggota'))->assertOk();
    $this->actingAs($pengurus)->get(route('dashboard.kumpul-rutin'))->assertOk();
});

test('pengguna terotentikasi (mentor) dapat mengakses rute internal dashboard', function () {
    $mentor = User::factory()->create(['role' => Role::Mentor]);

    $this->actingAs($mentor)->get(route('dashboard.laporan'))->assertOk();
    $this->actingAs($mentor)->get(route('dashboard.materi'))->assertOk();
    $this->actingAs($mentor)->get(route('dashboard.dokumentasi'))->assertOk();
    $this->actingAs($mentor)->get(route('dashboard.berita'))->assertOk();
    $this->actingAs($mentor)->get(route('dashboard.anggota'))->assertOk();
    $this->actingAs($mentor)->get(route('dashboard.kumpul-rutin'))->assertOk();
});

test('pengguna terotentikasi (anggota) dapat mengakses rute internal dashboard yang diizinkan dan dibatasi pada laporan, anggota, dan berita', function () {
    $anggota = User::factory()->create(['role' => Role::Anggota]);

    $this->actingAs($anggota)->get(route('dashboard.laporan'))->assertForbidden();
    $this->actingAs($anggota)->get(route('dashboard.anggota'))->assertForbidden();
    $this->actingAs($anggota)->get(route('dashboard.berita'))->assertForbidden();
    $this->actingAs($anggota)->get(route('dashboard.materi'))->assertOk();
    $this->actingAs($anggota)->get(route('dashboard.dokumentasi'))->assertOk();
    $this->actingAs($anggota)->get(route('dashboard.kumpul-rutin'))->assertOk();
});

test('admin dapat mengunduh template berita dan mengekspor berita', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    $this->actingAs($admin)->get(route('dashboard.berita.export'))->assertOk();
    $this->actingAs($admin)->get(route('dashboard.berita.template-docx'))->assertOk();
    $this->actingAs($admin)->get(route('dashboard.berita.template-csv'))->assertOk();
});
