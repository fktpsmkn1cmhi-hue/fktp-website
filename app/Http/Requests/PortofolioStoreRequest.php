<?php

namespace App\Http\Requests;

use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Foundation\Http\FormRequest;

class PortofolioStoreRequest extends FormRequest
{
    public function authorize(): bool
    {
        $user = $this->user();
        if (! $user) {
            return false;
        }

        if ($targetUser = $this->route('user')) {
            return $user->id === $targetUser->id || $user->isAdmin();
        }

        if ($portofolio = $this->route('portofolio')) {
            return $user->id === $portofolio->user_id || $user->isAdmin();
        }

        return false;
    }

    /**
     * @return array<string, ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        $isUpdate = $this->route('portofolio') !== null;
        $hasLinkOrImage = ! empty($this->input('tautan_eksternal')) || $this->hasFile('gambar_portofolio');
        $uploadedFile = $this->file('file_portofolio');
        $isVideo = $uploadedFile !== null && str_starts_with((string) $uploadedFile->getMimeType(), 'video/');

        return [
            'judul' => ['required', 'string', 'min:3', 'max:150'],
            'deskripsi' => ['required', 'string', 'min:10', 'max:2000'],
            'kategori' => ['required', 'string', 'max:80'],
            'peran' => ['nullable', 'string', 'max:120'],
            'teknologi' => ['nullable', 'string', 'max:300'],
            'tahun' => ['nullable', 'integer', 'min:2000', 'max:2100'],
            'tautan_eksternal' => ['nullable', 'url', 'max:255'],
            'tanggal_karya' => ['nullable', 'date'],
            'reason' => ['nullable', 'string', 'max:500'],
            'video_duration' => ['nullable', 'numeric', 'min:0', 'max:60'],
            'gambar_portofolio' => [
                'nullable',
                'file',
                'image',
                'mimes:jpg,jpeg,png,webp',
                'max:5120',
            ],
            'file_portofolio' => [
                $isUpdate || $hasLinkOrImage ? 'nullable' : 'required',
                'file',
                'mimes:pdf,jpg,jpeg,png,webp,mp4,webm,mov',
                $isVideo ? 'max:25600' : 'max:5120',
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'judul.required' => 'Judul karya portofolio wajib diisi.',
            'judul.min' => 'Judul karya minimal 3 karakter.',
            'judul.max' => 'Judul karya maksimal 150 karakter.',
            'deskripsi.required' => 'Deskripsi karya wajib diisi.',
            'deskripsi.min' => 'Deskripsi karya minimal 10 karakter.',
            'deskripsi.max' => 'Deskripsi karya maksimal 2000 karakter.',
            'kategori.required' => 'Kategori karya wajib diisi.',
            'kategori.max' => 'Kategori maksimal 80 karakter.',
            'tautan_eksternal.url' => 'Format tautan eksternal tidak valid (harus diawali http:// atau https://).',
            'tanggal_karya.date' => 'Format tanggal karya tidak valid.',
            'file_portofolio.required' => 'Berkas portofolio (PDF, gambar, video) atau tautan wajib diisi.',
            'file_portofolio.file' => 'Berkas portofolio harus berupa file yang valid.',
            'file_portofolio.mimes' => 'Berkas portofolio hanya mendukung format PDF, JPG, PNG, WEBP, MP4, WEBM, atau MOV.',
            'file_portofolio.max' => 'Ukuran berkas melebihi batas (maks 5 MB untuk PDF/gambar, maks 25 MB untuk video).',
            'video_duration.max' => 'Durasi video portofolio maksimal 1 menit (60 detik).',
        ];
    }
}
