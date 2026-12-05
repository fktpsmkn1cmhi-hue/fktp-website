<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([
            UserAndRoleSeeder::class,
            KategoriSeeder::class,
            BeritaSeeder::class,
            KegiatanSeeder::class,
            PendaftaranSeeder::class,
        ]);
    }
}
