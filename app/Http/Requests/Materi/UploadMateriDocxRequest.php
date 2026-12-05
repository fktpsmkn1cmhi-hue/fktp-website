<?php

namespace App\Http\Requests\Materi;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class UploadMateriDocxRequest extends FormRequest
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
            'judul' => ['required', 'string', 'max:255'],
            'kategori' => ['required', 'string', 'max:100'],
            'deskripsi' => ['nullable', 'string', 'max:1000'],
            'kegiatan_id' => ['nullable', 'integer', 'exists:kegiatan,id'],
            'file' => [
                'required',
                'file',
                'mimes:docx',
                'mimetypes:application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/zip',
                'max:10240',
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'judul.required' => 'Judul materi wajib diisi.',
            'kategori.required' => 'Kategori materi wajib dipilih.',
            'file.required' => 'Berkas dokumen materi wajib diunggah.',
            'file.mimes' => 'Hanya berkas berekstensi .docx yang diperbolehkan.',
            'file.mimetypes' => 'Format berkas harus berupa dokumen Microsoft Word (.docx).',
            'file.max' => 'Ukuran berkas dokumen maksimal 10 MB.',
            'kegiatan_id.exists' => 'Kegiatan yang dipilih tidak ditemukan.',
        ];
    }
}
