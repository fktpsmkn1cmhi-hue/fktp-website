<?php

namespace App\Http\Requests\Absensi;

use App\Enums\StatusAbsensi;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum;

class AbsenDiwakilkanRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'user_id' => ['required', 'integer', 'exists:users,id'],
            'status' => ['required', new Enum(StatusAbsensi::class)],
            'alasan_diwakilkan' => ['required', 'string', 'max:500'],
            'catatan' => ['nullable', 'string', 'max:500'],
            'foto' => ['nullable', 'file', 'image', 'mimes:jpg,jpeg,png', 'max:5120'],
        ];
    }

    public function messages(): array
    {
        return [
            'user_id.required' => 'Anggota yang diabsen wajib dipilih.',
            'user_id.exists' => 'Data anggota yang dipilih tidak ditemukan.',
            'status.required' => 'Status kehadiran wajib dipilih.',
            'status.Illuminate\Validation\Rules\Enum' => 'Status absensi tidak valid. Pilih antara hadir, izin, sakit, atau alpa.',
            'alasan_diwakilkan.required' => 'Alasan absensi diwakilkan wajib diisi.',
            'alasan_diwakilkan.max' => 'Alasan diwakilkan maksimal 500 karakter.',
            'foto.image' => 'Berkas bukti harus berupa gambar.',
            'foto.mimes' => 'Format foto harus berupa JPG, JPEG, atau PNG.',
            'foto.max' => 'Ukuran foto maksimal adalah 5 MB.',
            'catatan.max' => 'Catatan maksimal 500 karakter.',
        ];
    }
}
