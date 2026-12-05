<?php

use App\Models\User;
use Database\Seeders\UserAndRoleSeeder;

test('login screen can be rendered', function () {
    $response = $this->get('/login');

    $response->assertStatus(200);
});

test('users can authenticate using the login screen', function () {
    $user = User::factory()->create();

    $response = $this->post('/login', [
        'email' => $user->email,
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('dashboard', absolute: false));
});

test('users can authenticate using username', function () {
    $user = User::factory()->create(['username' => 'ketua_fktp']);

    $response = $this->post('/login', [
        'login' => 'ketua_fktp',
        'password' => 'password',
    ]);

    $this->assertAuthenticated();
    $response->assertRedirect(route('dashboard', absolute: false));
});

test('admin zafiradminuy can authenticate with tiaranih123', function () {
    $this->seed(UserAndRoleSeeder::class);

    $response = $this->post('/login', [
        'login' => 'zafiradminuy',
        'password' => 'tiaranih123',
    ]);

    $this->assertAuthenticated();
    $this->assertAuthenticatedAs(User::where('username', 'zafiradminuy')->first());
    $response->assertRedirect(route('dashboard', absolute: false));
});

test('users can not authenticate with invalid password', function () {
    $user = User::factory()->create();

    $this->post('/login', [
        'email' => $user->email,
        'password' => 'wrong-password',
    ]);

    $this->assertGuest();
});

test('users can logout', function () {
    $user = User::factory()->create();

    $response = $this->actingAs($user)->post('/logout');

    $this->assertGuest();
    $response->assertRedirect('/');
});
