<?php

namespace App\Jobs;

use App\Models\MateriKegiatan;
use App\Models\MateriTeks;
use DOMDocument;
use Exception;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use ZipArchive;

class EkstrakTeksMateriJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public function __construct(public MateriKegiatan $materi) {}

    public function handle(): void
    {
        $this->materi->update([
            'status_ekstraksi' => 'proses',
            'pesan_error_ekstraksi' => null,
        ]);

        if (empty($this->materi->file_path) || ! Storage::disk('local')->exists($this->materi->file_path)) {
            $this->materi->update([
                'status_ekstraksi' => 'gagal',
                'pesan_error_ekstraksi' => 'Berkas dokumen tidak ditemukan di penyimpanan server.',
            ]);

            return;
        }

        $fullPath = Storage::disk('local')->path($this->materi->file_path);

        if (! class_exists(ZipArchive::class)) {
            $this->materi->update([
                'status_ekstraksi' => 'gagal',
                'pesan_error_ekstraksi' => 'Ekstensi PHP ZipArchive tidak tersedia di server.',
            ]);

            return;
        }

        $zip = new ZipArchive;
        $openResult = $zip->open($fullPath);
        if ($openResult !== true) {
            $this->materi->update([
                'status_ekstraksi' => 'gagal',
                'pesan_error_ekstraksi' => 'Gagal membuka berkas DOCX. Berkas mungkin rusak atau tidak valid.',
            ]);

            return;
        }

        $xmlContent = $zip->getFromName('word/document.xml');
        $zip->close();

        if (! $xmlContent) {
            $this->materi->update([
                'status_ekstraksi' => 'gagal',
                'pesan_error_ekstraksi' => 'Struktur dokumen tidak valid: konten teks (word/document.xml) tidak ditemukan.',
            ]);

            return;
        }

        try {
            $paragraphs = $this->extractParagraphsFromXml($xmlContent);

            if (empty($paragraphs)) {
                $this->materi->update([
                    'status_ekstraksi' => 'gagal',
                    'pesan_error_ekstraksi' => 'Dokumen DOCX tidak memuat teks yang dapat diekstrak.',
                ]);

                return;
            }

            $chunks = self::chunkText($paragraphs);

            if (empty($chunks)) {
                $this->materi->update([
                    'status_ekstraksi' => 'gagal',
                    'pesan_error_ekstraksi' => 'Gagal memproses potongan teks dari dokumen.',
                ]);

                return;
            }

            DB::transaction(function () use ($chunks) {
                // Hapus teks ekstraksi lama jika ada (untuk re-ekstraksi)
                $this->materi->teksEkstraksi()->delete();

                foreach ($chunks as $index => $chunkText) {
                    MateriTeks::create([
                        'materi_id' => $this->materi->id,
                        'urutan' => $index + 1,
                        'isi' => $chunkText,
                        'jumlah_karakter' => mb_strlen($chunkText),
                    ]);
                }

                $this->materi->update([
                    'status_ekstraksi' => 'selesai',
                    'pesan_error_ekstraksi' => null,
                ]);
            });
        } catch (Exception $e) {
            Log::error("Gagal ekstraksi teks materi ID {$this->materi->id}: ".$e->getMessage());

            $this->materi->update([
                'status_ekstraksi' => 'gagal',
                'pesan_error_ekstraksi' => 'Terjadi kesalahan sistem saat membaca konten dokumen: '.$e->getMessage(),
            ]);
        }
    }

    /**
     * Mengekstrak seluruh teks paragraf dari word/document.xml
     *
     * @return array<string>
     */
    private function extractParagraphsFromXml(string $xmlContent): array
    {
        $dom = new DOMDocument;
        libxml_use_internal_errors(true);
        $dom->loadXML($xmlContent, LIBXML_NOENT | LIBXML_XINCLUDE | LIBXML_NOERROR | LIBXML_NOWARNING);
        libxml_clear_errors();

        $paragraphs = [];
        $pNodes = $dom->getElementsByTagNameNS('http://schemas.openxmlformats.org/wordprocessingml/2006/main', 'p');
        if ($pNodes->length === 0) {
            $pNodes = $dom->getElementsByTagName('p');
        }

        foreach ($pNodes as $p) {
            $text = trim($p->textContent);
            if ($text !== '') {
                $paragraphs[] = $text;
            }
        }

        return $paragraphs;
    }

    /**
     * Memotong teks per beberapa paragraf/kalimat sekitar 1500–2000 karakter tanpa memotong di tengah kalimat.
     *
     * @param  array<string>  $paragraphs
     * @return array<string>
     */
    public static function chunkText(array $paragraphs): array
    {
        $chunks = [];
        $currentChunk = '';

        foreach ($paragraphs as $p) {
            $p = trim($p);
            if ($p === '') {
                continue;
            }

            // Jika sebuah paragraf sangat panjang (> 2000 karakter), pecah per kalimat
            $units = mb_strlen($p) > 2000
                ? preg_split('/(?<=[.?!])\s+/u', $p, -1, PREG_SPLIT_NO_EMPTY)
                : [$p];

            foreach ($units as $unit) {
                $unit = trim($unit);
                if ($unit === '') {
                    continue;
                }

                $separator = $currentChunk === '' ? '' : "\n\n";
                $potentialLength = mb_strlen($currentChunk) + mb_strlen($separator) + mb_strlen($unit);

                if ($potentialLength <= 2000) {
                    $currentChunk .= $separator.$unit;
                    // Jika sudah mencapai batas ideal 1500+ dan berakhiran tanda baca kalimat lengkap
                    if (mb_strlen($currentChunk) >= 1500 && preg_match('/[.?!]$/u', $currentChunk)) {
                        $chunks[] = $currentChunk;
                        $currentChunk = '';
                    }
                } else {
                    if ($currentChunk !== '') {
                        $chunks[] = $currentChunk;
                    }
                    $currentChunk = $unit;
                }
            }
        }

        if ($currentChunk !== '') {
            $chunks[] = $currentChunk;
        }

        return $chunks;
    }
}
