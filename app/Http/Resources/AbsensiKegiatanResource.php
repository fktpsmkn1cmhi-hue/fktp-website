<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class AbsensiKegiatanResource extends JsonResource
{
    /**
     * Transform the resource into an array.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $statusValue = is_string($this->status) ? $this->status : $this->status->value;
        $metodeValue = is_string($this->metode) ? $this->metode : $this->metode->value;

        return [
            'id' => $this->id,
            'kegiatan_id' => $this->kegiatan_id,
            'nama_kegiatan' => $this->kegiatan?->nama_kegiatan,
            'user_id' => $this->user_id,
            'nama_anggota' => $this->user?->name,
            'username_anggota' => $this->user?->username,
            'status' => $statusValue,
            'metode' => $metodeValue,
            'dicatat_oleh' => $this->dicatat_oleh,
            'nama_pencatat' => $this->pencatat?->name,
            'alasan_diwakilkan' => $this->alasan_diwakilkan,
            'catatan' => $this->catatan,
            'has_foto_bukti' => ! empty($this->foto_bukti_path),
            'foto_url' => ! empty($this->foto_bukti_path) ? url("/api/absensi/{$this->id}/foto") : null,
            'waktu_absen' => $this->waktu_absen?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
