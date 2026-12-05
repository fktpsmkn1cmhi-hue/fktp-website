<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class MateriKegiatanResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'judul' => $this->judul,
            'slug' => $this->slug,
            'kategori' => $this->kategori,
            'deskripsi' => $this->deskripsi,
            'uploader_id' => $this->uploader_id,
            'uploader_nama' => $this->uploader?->name,
            'kegiatan_id' => $this->kegiatan_id,
            'nama_kegiatan' => $this->kegiatan?->nama_kegiatan,
            'file_url' => $this->file_url,
            'has_docx_file' => ! empty($this->file_path),
            'status' => $this->status,
            'status_ekstraksi' => $this->status_ekstraksi,
            'pesan_error_ekstraksi' => $this->pesan_error_ekstraksi,
            'total_bagian_teks' => $this->teksEkstraksi()->count(),
            'teks_ekstraksi' => $this->whenLoaded('teksEkstraksi', function () {
                return $this->teksEkstraksi->map(fn ($item) => [
                    'id' => $item->id,
                    'urutan' => $item->urutan,
                    'isi' => $item->isi,
                    'jumlah_karakter' => $item->jumlah_karakter,
                ]);
            }),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
