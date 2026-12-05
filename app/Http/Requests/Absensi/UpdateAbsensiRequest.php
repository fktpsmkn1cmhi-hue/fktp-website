<?php

namespace App\Http\Requests\Absensi;

use App\Enums\StatusAbsensi;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rules\Enum;

class UpdateAbsensiRequest extends FormRequest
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
            'status' => ['sometimes', 'required', new Enum(StatusAbsensi::class)],
            'alasan_diwakilkan' => ['nullable', 'string', 'max:500'],
            'catatan' => ['nullable', 'string', 'max:500'],
        ];
    }

    public function messages(): array
    {
        return [
            'status.Illuminate\Validation\Rules\Enum' => 'Status absensi tidak valid. Pilih antara hadir, izin, sakit, atau alpa.',
            'alasan_diwakilkan.max' => 'Alasan diwakilkan maksimal 500 karakter.',
            'catatan.max' => 'Catatan maksimal 500 karakter.',
        ];
    }
}
