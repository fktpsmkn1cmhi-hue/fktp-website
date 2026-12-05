<?php

use App\Enums\Role;
use App\Models\User;

test('admin dapat melihat halaman kelola mentor', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);
    $mentor = User::factory()->create(['role' => Role::Mentor, 'name' => 'Pak Budi']);

    $this->actingAs($admin)
        ->get(route('admin.mentor.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('Admin/Mentor/Index')
            ->has('mentors.data', 1)
        );
});

test('non-admin tidak dapat mengakses halaman kelola mentor (403)', function () {
    $pengurus = User::factory()->create(['role' => Role::Pengurus]);

    $this->actingAs($pengurus)
        ->get(route('admin.mentor.index'))
        ->assertForbidden();
});

test('admin dapat menambahkan mentor baru', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    $response = $this->actingAs($admin)
        ->post(route('admin.mentor.store'), [
            'name' => 'Ir. Hendra Saputra',
            'username' => 'hendra_iot',
            'email' => 'hendra@fktp.sch.id',
            'password' => 'password123',
            'no_hp' => '081234567890',
        ]);

    $response->assertRedirect()
        ->assertSessionHas('success');

    $this->assertDatabaseHas('users', [
        'name' => 'Ir. Hendra Saputra',
        'username' => 'hendra_iot',
        'email' => 'hendra@fktp.sch.id',
        'role' => Role::Mentor->value,
    ]);
});
