<?php

namespace App\Http\Requests;

use App\Models\Angkatan;
use Closure;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class ProfilAnggotaUpdateRequest extends FormRequest
{
    public const VALID_DIVISI = ['Inti', 'Pendidikan', 'Humas', 'Media'];

    public function authorize(): bool
    {
        $targetUser = $this->route('user');

        return $this->user() !== null
            && $targetUser !== null
            && ($this->user()->id === $targetUser->id || $this->user()->isAdmin());
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $validAngkatanIds = Angkatan::options()->pluck('id')->all();
        $isAdmin = $this->user()?->isAdmin() ?? false;

        return [
            'name' => ['required', 'string', 'min:3', 'max:120'],
            'no_hp' => ['nullable', 'string', 'regex:/^(\+62|62|0)8[0-9]{7,12}$/'],
            'kelas' => ['required', 'string', 'max:50'],
            'jurusan' => ['required', 'string', 'max:100'],
            'jabatan' => [$isAdmin ? 'required' : 'nullable', 'string', 'max:100'],
            'status' => ['nullable', 'string', Rule::in(['aktif', 'pasif', 'lengser'])],
            'tanggal_lahir' => [$isAdmin ? 'nullable' : 'required', 'date', 'before_or_equal:today'],
            'divisi' => ['nullable', 'string', Rule::in(self::VALID_DIVISI)],
            'angkatan_id' => [$isAdmin ? 'required' : 'nullable', 'integer', Rule::in($validAngkatanIds)],
            'tahun_kelulusan' => ['nullable', 'integer', 'min:2026', 'max:2110'],
            'bio' => ['nullable', 'string', 'max:1500'],
            'pengalaman' => ['nullable', 'string', 'max:3000'],
            'email_kontak' => ['nullable', 'email:rfc,filter', 'max:150'],
            'tampilkan_email' => ['nullable', 'boolean'],
            'tampilkan_tanggal_lahir' => ['nullable', 'boolean'],
            'reason' => ['nullable', 'string', 'max:500'],
            'hapus_foto' => ['nullable', 'boolean'],
            'keahlian' => [
                'required',
                'string',
                'max:300',
                function (string $attribute, mixed $value, Closure $fail): void {
                    $items = collect(explode(',', (string) $value))
                        ->map(fn (string $item) => trim($item))
                        ->filter()
                        ->values();

                    if ($items->count() < 1) {
                        $fail('Keahlian utama minimal 1 item.');
                    } elseif ($items->count() > 5) {
                        $fail('Keahlian utama maksimal 5 item (pisahkan dengan koma).');
                    }
                },
            ],
            'foto' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png,webp', 'max:2048'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.required' => 'Nama lengkap wajib diisi.',
            'name.min' => 'Nama lengkap minimal 3 karakter.',
            'name.max' => 'Nama lengkap maksimal 120 karakter.',
            'no_hp.regex' => 'Format nomor HP tidak valid (contoh: 081234567890 atau +6281234567890).',
            'kelas.required' => 'Kelas wajib diisi.',
            'kelas.max' => 'Kelas maksimal 50 karakter.',
            'jurusan.required' => 'Jurusan wajib diisi.',
            'jurusan.max' => 'Jurusan maksimal 100 karakter.',
            'jabatan.required' => 'Jabatan wajib diisi.',
            'jabatan.max' => 'Jabatan maksimal 100 karakter.',
            'tanggal_lahir.required' => 'Tanggal lahir wajib diisi.',
            'tanggal_lahir.date' => 'Tanggal lahir harus berupa tanggal yang valid.',
            'tanggal_lahir.before_or_equal' => 'Tanggal lahir tidak boleh di masa depan.',
            'divisi.in' => 'Pilihan divisi tidak valid. Pilih salah satu: Inti, Pendidikan, Humas, atau Media.',
            'angkatan_id.required' => 'Angkatan wajib dipilih.',
            'angkatan_id.in' => 'Pilihan angkatan tidak sesuai dengan data angkatan yang terdaftar.',
            'keahlian.required' => 'Keahlian utama wajib diisi (minimal 1, maksimal 5).',
            'keahlian.max' => 'Daftar keahlian maksimal 300 karakter.',
            'foto.image' => 'Berkas foto harus berupa gambar yang valid.',
            'foto.mimes' => 'Foto profil hanya mendukung format JPG, PNG, atau WEBP.',
            'foto.max' => 'Ukuran foto profil maksimal 2 MB.',
            'email_kontak.email' => 'Format email kontak tidak valid.',
            'email_kontak.max' => 'Email kontak maksimal 150 karakter.',
        ];
    }
}
