<?php

namespace App\Models\Concerns;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Auth;

trait TracksDeletedBy
{
    public static function bootTracksDeletedBy(): void
    {
        static::deleting(function ($model): void {
            if (method_exists($model, 'isForceDeleting') && $model->isForceDeleting()) {
                return;
            }

            if ($model->deleted_by === null && Auth::check()) {
                $model->deleted_by = Auth::id();
                $model->newQueryWithoutScopes()
                    ->whereKey($model->getKey())
                    ->update(['deleted_by' => Auth::id()]);
            }
        });

        static::restoring(function ($model): void {
            $model->deleted_by = null;
        });
    }

    /**
     * Filter item di "Baru Dihapus" agar hanya menampilkan milik akun yang menghapusnya.
     * Untuk item lama yang belum memiliki deleted_by (NULL), hanya tampil ke pemilik datanya
     * jika tabel memiliki kolom pemilik yang jelas; selain itu disembunyikan agar tidak bocor.
     */
    public function scopeOwnedTrash(Builder $query, int $userId): Builder
    {
        $ownerColumn = $this->trashLegacyOwnerColumn();

        return $query->onlyTrashed()->where(function (Builder $q) use ($userId, $ownerColumn): void {
            $q->where($this->qualifyColumn('deleted_by'), $userId);

            if ($ownerColumn !== null) {
                $q->orWhere(function (Builder $legacy) use ($userId, $ownerColumn): void {
                    $legacy->whereNull($this->qualifyColumn('deleted_by'))
                        ->where($this->qualifyColumn($ownerColumn), $userId);
                });
            }
        });
    }

    protected function trashLegacyOwnerColumn(): ?string
    {
        return null;
    }
}
