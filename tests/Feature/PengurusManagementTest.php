<?php

use App\Enums\Role;
use App\Models\AnggotaProfile;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

test('tamu tidak dapat mengakses modul pengurus', function () {
    $this->get(route('dashboard.pengurus'))->assertRedirect('/login');
    $this->get(route('dashboard.pengurus.export-excel'))->assertRedirect('/login');
});

test('anggota biasa tidak dapat mengakses modul pengurus', function () {
    $anggota = User::factory()->create(['role' => Role::Anggota]);

    $this->actingAs($anggota)
        ->get(route('dashboard.pengurus'))
        ->assertForbidden();
});

test('mentor / pembina dapat melihat dan mengunduh data pengurus tetapi dilarang menambah, mengubah, atau menghapus', function () {
    $mentor = User::factory()->create(['role' => Role::Mentor]);
    $pengurus = User::factory()->create(['role' => Role::Pengurus]);
    AnggotaProfile::create([
        'user_id' => $pengurus->id,
        'divisi' => 'Media',
        'jabatan' => 'Koordinator Divisi',
        'kelas' => 'XI RPL 1',
        'jurusan' => 'RPL',
        'status' => 'aktif',
    ]);

    // Mentor BISA melihat
    $this->actingAs($mentor)
        ->get(route('dashboard.pengurus'))
        ->assertOk();

    // Mentor BISA mengunduh excel
    $this->actingAs($mentor)
        ->get(route('dashboard.pengurus.export-excel'))
        ->assertOk()
        ->assertHeader('content-type', 'text/csv; charset=UTF-8');

    // Mentor DILARANG menambah pengurus
    $this->actingAs($mentor)
        ->post(route('dashboard.pengurus.store'), [
            'name' => 'Pengurus Percobaan',
            'email' => 'percobaan@fktp.sch.id',
            'divisi' => 'Media',
            'jabatan' => 'Anggota Divisi',
        ])
        ->assertForbidden();

    // Mentor DILARANG mengubah pengurus
    $this->actingAs($mentor)
        ->post(route('dashboard.pengurus.update', $pengurus->id), [
            'name' => 'Diubah Mentor',
            'email' => $pengurus->email,
            'divisi' => 'Media',
            'jabatan' => 'Anggota Divisi',
        ])
        ->assertForbidden();

    // Mentor DILARANG menghapus pengurus
    $this->actingAs($mentor)
        ->delete(route('dashboard.pengurus.destroy', $pengurus->id))
        ->assertForbidden();
});

test('pengurus inti dan admin dapat menambah, mengedit, dan menghapus pengurus', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    // Admin menambah pengurus
    $response = $this->actingAs($admin)
        ->post(route('dashboard.pengurus.store'), [
            'name' => 'Dwi Handayani',
            'email' => 'dwihandayani@fktp.sch.id',
            'no_hp' => '081234567890',
            'divisi' => 'Acara',
            'jabatan' => 'Koordinator Divisi',
            'kelas' => 'XI MIPA 2',
            'jurusan' => 'MIPA',
            'password' => 'secret123',
        ]);

    $response->assertRedirect();
    $this->assertDatabaseHas('users', [
        'name' => 'Dwi Handayani',
        'email' => 'dwihandayani@fktp.sch.id',
        'initial_password' => 'secret123',
    ]);

    $createdUser = User::where('email', 'dwihandayani@fktp.sch.id')->first();
    $this->assertDatabaseHas('anggota_profiles', [
        'user_id' => $createdUser->id,
        'divisi' => 'Acara',
        'jabatan' => 'Koordinator Divisi',
    ]);

    // Admin mengupdate pengurus
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.update', $createdUser->id), [
            'name' => 'Dwi Handayani S.',
            'email' => 'dwihandayani@fktp.sch.id',
            'divisi' => 'Inti',
            'jabatan' => 'Sekretaris',
            'kelas' => 'XI MIPA 2',
            'jurusan' => 'MIPA',
        ])
        ->assertRedirect();

    $this->assertDatabaseHas('users', ['name' => 'Dwi Handayani S.']);
    $this->assertDatabaseHas('anggota_profiles', ['user_id' => $createdUser->id, 'divisi' => 'Inti', 'jabatan' => 'Sekretaris']);

    // Admin soft-delete pengurus
    $this->actingAs($admin)
        ->delete(route('dashboard.pengurus.destroy', $createdUser->id))
        ->assertRedirect();

    $this->assertSoftDeleted('users', ['id' => $createdUser->id]);
});

test('unduh template pengurus dalam format excel dan docx berjalan sukses', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    $this->actingAs($admin)
        ->get(route('dashboard.pengurus.template', ['format' => 'csv']))
        ->assertOk()
        ->assertHeader('content-type', 'text/csv; charset=UTF-8');

    $this->actingAs($admin)
        ->get(route('dashboard.pengurus.template', ['format' => 'docx']))
        ->assertOk()
        ->assertHeader('content-type', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
});

test('admin dapat menambah pengurus dengan input minimal dan nilai kosong', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    $response = $this->actingAs($admin)
        ->post(route('dashboard.pengurus.store'), [
            'name' => 'Ahmad Fauzi',
            'email' => 'ahmadfauzi@fktp.sch.id',
            'username' => '',
            'no_hp' => '',
            'divisi' => 'Media',
            'jabatan' => 'Koordinator Divisi',
            'kelas' => '',
            'jurusan' => 'Rekayasa Perangkat Lunak',
            'password' => '',
        ]);

    $response->assertRedirect();
    $response->assertSessionHasNoErrors();
    $this->assertDatabaseHas('users', [
        'name' => 'Ahmad Fauzi',
        'email' => 'ahmadfauzi@fktp.sch.id',
        'role' => Role::Pengurus->value,
    ]);
});

test('pengurus inti (ketua) dapat menambah, mengedit, dan menghapus pengurus', function () {
    $ketua = User::factory()->create(['role' => Role::Pengurus]);
    AnggotaProfile::create([
        'user_id' => $ketua->id,
        'divisi' => 'Inti',
        'jabatan' => 'Ketua',
        'kelas' => 'XII RPL 1',
        'jurusan' => 'RPL',
        'status' => 'aktif',
    ]);

    // Ketua menambah pengurus
    $response = $this->actingAs($ketua)
        ->post(route('dashboard.pengurus.store'), [
            'name' => 'Siti Nurhaliza',
            'email' => 'siti@fktp.sch.id',
            'divisi' => 'Humas',
            'jabatan' => 'Koordinator Divisi',
            'jurusan' => 'Teknik Komputer dan Jaringan',
        ]);

    $response->assertRedirect();
    $response->assertSessionHasNoErrors();
    $this->assertDatabaseHas('users', ['name' => 'Siti Nurhaliza']);

    $createdUser = User::where('email', 'siti@fktp.sch.id')->first();

    // Ketua mengedit pengurus
    $responseEdit = $this->actingAs($ketua)
        ->post(route('dashboard.pengurus.update', $createdUser->id), [
            'name' => 'Siti Nurhaliza Putri',
            'email' => 'siti@fktp.sch.id',
            'divisi' => 'Pendidikan',
            'jabatan' => 'Koordinator Divisi',
            'jurusan' => 'Teknik Komputer dan Jaringan',
        ]);

    $responseEdit->assertRedirect();
    $this->assertDatabaseHas('users', ['name' => 'Siti Nurhaliza Putri']);

    // Ketua menghapus pengurus
    $responseDelete = $this->actingAs($ketua)
        ->delete(route('dashboard.pengurus.destroy', $createdUser->id));

    $responseDelete->assertRedirect();
    $this->assertSoftDeleted('users', ['id' => $createdUser->id]);
});

test('admin dapat mengunggah, mengganti, dan menghapus foto profil pengurus', function () {
    Storage::fake('public');
    $admin = User::factory()->create(['role' => Role::Admin]);

    $foto1 = UploadedFile::fake()->image('pengurus1.jpg', 400, 500);

    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.store'), [
            'name' => 'Raka Pratama',
            'email' => 'raka.pengurus@fktp.sch.id',
            'divisi' => 'Inti',
            'jabatan' => 'Ketua',
            'jurusan' => 'Rekayasa Perangkat Lunak',
            'angkatan_sekolah' => 51,
            'foto' => $foto1,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $pengurus = User::where('email', 'raka.pengurus@fktp.sch.id')->firstOrFail();
    expect($pengurus->avatar_url)->not->toBeNull();
    $path1 = substr((string) $pengurus->avatar_url, strlen('/storage/'));
    Storage::disk('public')->assertExists($path1);

    // Ganti foto
    $foto2 = UploadedFile::fake()->image('pengurus2.png', 400, 500);
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.update', $pengurus->id), [
            'name' => 'Raka Pratama',
            'email' => 'raka.pengurus@fktp.sch.id',
            'divisi' => 'Inti',
            'jabatan' => 'Ketua',
            'jurusan' => 'Rekayasa Perangkat Lunak',
            'angkatan_sekolah' => 51,
            'foto' => $foto2,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $pengurus->refresh();
    $path2 = substr((string) $pengurus->avatar_url, strlen('/storage/'));
    Storage::disk('public')->assertMissing($path1);
    Storage::disk('public')->assertExists($path2);

    // Hapus foto
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.update', $pengurus->id), [
            'name' => 'Raka Pratama',
            'email' => 'raka.pengurus@fktp.sch.id',
            'divisi' => 'Inti',
            'jabatan' => 'Ketua',
            'jurusan' => 'Rekayasa Perangkat Lunak',
            'angkatan_sekolah' => 51,
            'hapus_foto' => true,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $pengurus->refresh();
    expect($pengurus->avatar_url)->toBeNull();
    Storage::disk('public')->assertMissing($path2);
});

test('pengurus inti otomatis menjadi admin sedangkan divisi lain tetap pengurus biasa', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);

    // Tambah Pengurus Inti -> otomatis Admin
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.store'), [
            'name' => 'Ketua Inti Baru',
            'email' => 'ketua.inti@fktp.sch.id',
            'divisi' => 'Inti',
            'jabatan' => 'Ketua',
            'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
            'angkatan_sekolah' => 51,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $inti = User::where('email', 'ketua.inti@fktp.sch.id')->firstOrFail();
    expect($inti->role)->toBe(Role::Admin);

    // Tambah Pengurus Divisi Media -> tetap Pengurus biasa
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.store'), [
            'name' => 'Koor Media Baru',
            'email' => 'koor.media@fktp.sch.id',
            'divisi' => 'Media',
            'jabatan' => 'Koordinator Divisi',
            'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
            'angkatan_sekolah' => 51,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    $media = User::where('email', 'koor.media@fktp.sch.id')->firstOrFail();
    expect($media->role)->toBe(Role::Pengurus);

    // Pindahkan Media -> Inti -> otomatis jadi Admin
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.update', $media->id), [
            'name' => 'Koor Media Baru',
            'email' => 'koor.media@fktp.sch.id',
            'divisi' => 'Inti',
            'jabatan' => 'Sekretaris',
            'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
            'angkatan_sekolah' => 51,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect($media->fresh()->role)->toBe(Role::Admin);

    // Pindahkan Inti -> Humas -> kembali jadi Pengurus biasa
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.update', $media->id), [
            'name' => 'Koor Media Baru',
            'email' => 'koor.media@fktp.sch.id',
            'divisi' => 'Humas',
            'jabatan' => 'Anggota Divisi',
            'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
            'angkatan_sekolah' => 51,
        ])
        ->assertRedirect()
        ->assertSessionHasNoErrors();

    expect($media->fresh()->role)->toBe(Role::Pengurus);
});

test('pengurus biasa selain inti hanya bisa melihat data anggota tanpa CRUD atau ekspor', function () {
    $pengurusBiasa = User::factory()->create(['role' => Role::Pengurus]);
    AnggotaProfile::create([
        'user_id' => $pengurusBiasa->id,
        'divisi' => 'Media',
        'jabatan' => 'Anggota Divisi',
        'kelas' => 'A',
        'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
        'status' => 'aktif',
    ]);

    $anggotaTarget = User::factory()->create(['role' => Role::Anggota]);
    AnggotaProfile::create([
        'user_id' => $anggotaTarget->id,
        'divisi' => null,
        'jabatan' => 'Anggota',
        'kelas' => 'B',
        'jurusan' => 'Rekayasa Perangkat Lunak (RPL)',
        'status' => 'aktif',
    ]);

    // Boleh melihat halaman daftar anggota
    $this->actingAs($pengurusBiasa)
        ->get(route('dashboard.anggota'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->where('canManage', false)
            ->where('canExport', false)
        );

    // Dilarang CRUD & ekspor data anggota
    $this->actingAs($pengurusBiasa)
        ->post(route('dashboard.anggota.store'), ['name' => 'Coba Tambah'])
        ->assertForbidden();

    $this->actingAs($pengurusBiasa)
        ->post(route('dashboard.anggota.update', $anggotaTarget->id), ['name' => 'Coba Edit'])
        ->assertForbidden();

    $this->actingAs($pengurusBiasa)
        ->delete(route('dashboard.anggota.destroy', $anggotaTarget->id))
        ->assertForbidden();

    $this->actingAs($pengurusBiasa)
        ->get(route('dashboard.anggota.export-excel'))
        ->assertForbidden();

    $this->actingAs($pengurusBiasa)
        ->get(route('dashboard.anggota.export-pdf'))
        ->assertForbidden();
});

test('admin dan pengurus inti dapat mengubah status keaktifan pengurus (aktif, pasif, lengser)', function () {
    $admin = User::factory()->create(['role' => Role::Admin]);
    $pengurus = User::factory()->create(['role' => Role::Pengurus]);
    $profile = AnggotaProfile::create([
        'user_id' => $pengurus->id,
        'divisi' => 'Media',
        'jabatan' => 'Koordinator Divisi',
        'kelas' => 'XI MIPA 1',
        'jurusan' => 'MIPA',
        'status' => 'aktif',
    ]);

    // Admin mengubah status menjadi pasif
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.status', $pengurus->id), ['status' => 'pasif'])
        ->assertRedirect();

    $this->assertDatabaseHas('anggota_profiles', [
        'user_id' => $pengurus->id,
        'status' => 'pasif',
    ]);

    // Admin mengubah status menjadi lengser
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.status', $pengurus->id), ['status' => 'lengser'])
        ->assertRedirect();

    $this->assertDatabaseHas('anggota_profiles', [
        'user_id' => $pengurus->id,
        'status' => 'lengser',
    ]);

    // Admin mengaktifkan kembali
    $this->actingAs($admin)
        ->post(route('dashboard.pengurus.status', $pengurus->id), ['status' => 'aktif'])
        ->assertRedirect();

    $this->assertDatabaseHas('anggota_profiles', [
        'user_id' => $pengurus->id,
        'status' => 'aktif',
    ]);
});

test('pengurus biasa dilarang mengubah status keaktifan pengurus lain', function () {
    $pengurus1 = User::factory()->create(['role' => Role::Pengurus]);
    AnggotaProfile::create([
        'user_id' => $pengurus1->id,
        'divisi' => 'Media',
        'jabatan' => 'Anggota Divisi',
        'kelas' => 'XI MIPA 1',
        'jurusan' => 'MIPA',
        'status' => 'aktif',
    ]);

    $pengurus2 = User::factory()->create(['role' => Role::Pengurus]);
    AnggotaProfile::create([
        'user_id' => $pengurus2->id,
        'divisi' => 'Acara',
        'jabatan' => 'Anggota Divisi',
        'kelas' => 'XI MIPA 2',
        'jurusan' => 'MIPA',
        'status' => 'aktif',
    ]);

    $this->actingAs($pengurus1)
        ->post(route('dashboard.pengurus.status', $pengurus2->id), ['status' => 'pasif'])
        ->assertForbidden();
});

test('pengurus dengan status pasif diblokir saat mencoba login ke sistem', function () {
    $pengurus = User::factory()->create([
        'username' => 'penguruspasif',
        'email' => 'pasif@fktp.sch.id',
        'password' => bcrypt('password123'),
        'role' => Role::Pengurus,
    ]);

    AnggotaProfile::create([
        'user_id' => $pengurus->id,
        'divisi' => 'Media',
        'jabatan' => 'Anggota Divisi',
        'kelas' => 'XI MIPA 1',
        'jurusan' => 'MIPA',
        'status' => 'pasif',
    ]);

    $response = $this->post('/login', [
        'login' => 'penguruspasif',
        'password' => 'password123',
    ]);

    $response->assertSessionHasErrors('login');
    $this->assertGuest();
});
