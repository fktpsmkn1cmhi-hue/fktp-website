<?php

namespace App\Services;

use App\Models\Portofolio;
use GdImage;
use Illuminate\Support\Facades\Storage;
use RuntimeException;
use Throwable;

class PortfolioWatermarkService
{
    private function logoPath(): string
    {
        return public_path('images/logo-fktp.jpg');
    }

    /**
     * Proses seluruh berkas dan sampul portofolio menjadi versi ber-watermark logo FKTP di server.
     * File asli tetap aman di storage privat dan tidak pernah dikirim ke browser.
     */
    public function process(Portofolio $portofolio): bool
    {
        if (! extension_loaded('gd')) {
            $portofolio->update([
                'watermark_status' => 'failed',
                'watermark_error' => 'Ekstensi PHP GD tidak tersedia di server.',
            ]);

            return false;
        }

        $logoFile = $this->logoPath();
        if (! is_file($logoFile)) {
            $portofolio->update([
                'watermark_status' => 'failed',
                'watermark_error' => 'Logo FKTP tidak ditemukan di server.',
            ]);

            return false;
        }

        $portofolio->update([
            'watermark_status' => 'processing',
            'watermark_error' => null,
        ]);

        try {
            $watermarkPages = [];
            $watermarkCoverPath = null;

            $sourceFile = $portofolio->original_file_path ?: $portofolio->file_path;
            $hasAnyMedia = false;

            // 1. Proses sampul (gambar_path) jika ada
            if ($portofolio->gambar_path && Storage::disk('local')->exists($portofolio->gambar_path)) {
                $hasAnyMedia = true;
                $absCover = Storage::disk('local')->path($portofolio->gambar_path);
                $outCoverRel = "private/watermarked/{$portofolio->user_id}/pf_{$portofolio->id}_cover.png";
                $this->applyWatermarkToImageFile($absCover, $outCoverRel);
                $watermarkCoverPath = $outCoverRel;
            }

            // 2. Proses berkas utama (gambar atau PDF)
            if ($sourceFile && Storage::disk('local')->exists($sourceFile)) {
                $hasAnyMedia = true;
                $absFile = Storage::disk('local')->path($sourceFile);
                $mime = (string) ($portofolio->mime_type ?? mime_content_type($absFile) ?: '');

                if (str_starts_with($mime, 'image/')) {
                    $outRel = "private/watermarked/{$portofolio->user_id}/pf_{$portofolio->id}_page_1.png";
                    $this->applyWatermarkToImageFile($absFile, $outRel);
                    $watermarkPages[] = $outRel;
                } elseif ($mime === 'application/pdf' || str_ends_with(strtolower($sourceFile), '.pdf')) {
                    $watermarkPages = $this->renderAndWatermarkPdf($portofolio, $absFile);
                }
            }

            if ($hasAnyMedia && empty($watermarkPages) && $watermarkCoverPath === null) {
                throw new RuntimeException('Gagal menghasilkan gambar ber-watermark untuk berkas portofolio.');
            }

            $portofolio->update([
                'original_file_path' => $sourceFile ?: $portofolio->original_file_path,
                'watermark_paths' => $watermarkPages,
                'watermark_cover_path' => $watermarkCoverPath,
                'watermark_status' => 'ready',
                'watermark_error' => null,
            ]);

            return true;
        } catch (Throwable $e) {
            $portofolio->update([
                'watermark_status' => 'failed',
                'watermark_error' => mb_substr($e->getMessage(), 0, 480),
            ]);

            return false;
        }
    }

    private function applyWatermarkToImageFile(string $absInputPath, string $relativeOutputPath): void
    {
        $raw = @file_get_contents($absInputPath);
        if ($raw === false) {
            throw new RuntimeException('Berkas gambar asli tidak dapat dibaca.');
        }

        $src = @imagecreatefromstring($raw);
        if (! $src instanceof GdImage) {
            throw new RuntimeException('Format gambar tidak valid atau rusak.');
        }

        $width = imagesx($src);
        $height = imagesy($src);

        // Normalisasi resolusi agar tajam namun ringan di canvas (maks lebar 1600px)
        $maxW = 1600;
        if ($width > $maxW) {
            $ratio = $maxW / $width;
            $newW = $maxW;
            $newH = max(1, (int) round($height * $ratio));
            $resized = imagecreatetruecolor($newW, $newH);
            imagefill($resized, 0, 0, imagecolorallocate($resized, 255, 255, 255));
            imagecopyresampled($resized, $src, 0, 0, 0, 0, $newW, $newH, $width, $height);
            imagedestroy($src);
            $src = $resized;
            $width = $newW;
            $height = $newH;
        }

        $canvas = imagecreatetruecolor($width, $height);
        imagefill($canvas, 0, 0, imagecolorallocate($canvas, 255, 255, 255));
        imagecopy($canvas, $src, 0, 0, 0, 0, $width, $height);
        imagedestroy($src);

        $this->stampLogoWatermark($canvas, $width, $height);

        $absOut = Storage::disk('local')->path($relativeOutputPath);
        $dir = dirname($absOut);
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        if (! imagepng($canvas, $absOut, 6)) {
            imagedestroy($canvas);
            throw new RuntimeException('Gagal menyimpan berkas hasil watermark.');
        }

        imagedestroy($canvas);
    }

    /**
     * Ubah setiap halaman PDF menjadi gambar PNG ber-watermark logo FKTP.
     *
     * @return list<string>
     */
    private function renderAndWatermarkPdf(Portofolio $portofolio, string $absPdfPath): array
    {
        $tmpDir = storage_path('app/private/tmp_pdf_'.$portofolio->id.'_'.uniqid());
        if (! is_dir($tmpDir)) {
            mkdir($tmpDir, 0755, true);
        }

        $renderedFiles = [];

        try {
            // 1. Coba pdftoppm jika tersedia di OS
            $prefix = $tmpDir.DIRECTORY_SEPARATOR.'page';
            @exec('pdftoppm -png -r 140 '.escapeshellarg($absPdfPath).' '.escapeshellarg($prefix).' 2>&1', $out, $code);
            if ($code === 0) {
                $glob = glob($prefix.'-*.png') ?: [];
                natsort($glob);
                $renderedFiles = array_values($glob);
            }

            // 2. Fallback: coba Ghostscript (gswin64c / gs) jika tersedia
            if (empty($renderedFiles)) {
                $gsBin = DIRECTORY_SEPARATOR === '\\' ? 'gswin64c' : 'gs';
                $pattern = $tmpDir.DIRECTORY_SEPARATOR.'gs_%03d.png';
                @exec($gsBin.' -dSAFER -dBATCH -dNOPAUSE -sDEVICE=png16m -r140 -sOutputFile='.escapeshellarg($pattern).' '.escapeshellarg($absPdfPath).' 2>&1', $gsOut, $gsCode);
                if ($gsCode === 0) {
                    $glob = glob($tmpDir.DIRECTORY_SEPARATOR.'gs_*.png') ?: [];
                    natsort($glob);
                    $renderedFiles = array_values($glob);
                }
            }

            $resultPaths = [];

            if (! empty($renderedFiles)) {
                foreach (array_slice($renderedFiles, 0, 20) as $idx => $pngPath) {
                    $pageNum = $idx + 1;
                    $outRel = "private/watermarked/{$portofolio->user_id}/pf_{$portofolio->id}_page_{$pageNum}.png";
                    $this->applyWatermarkToImageFile($pngPath, $outRel);
                    $resultPaths[] = $outRel;
                }

                return $resultPaths;
            }

            // 3. Fallback murni PHP GD (jika pdftoppm & gs belum terpasang di server)
            // Tetap menghasilkan gambar PNG ber-watermark logo FKTP sehingga PDF asli tidak pernah dikirim ke browser.
            $outRel = "private/watermarked/{$portofolio->user_id}/pf_{$portofolio->id}_page_1.png";
            $this->renderPdfFallbackImage($portofolio, $outRel);

            return [$outRel];
        } finally {
            foreach (glob($tmpDir.DIRECTORY_SEPARATOR.'*') ?: [] as $f) {
                @unlink($f);
            }
            @rmdir($tmpDir);
        }
    }

    private function renderPdfFallbackImage(Portofolio $portofolio, string $relativeOutputPath): void
    {
        $w = 1200;
        $h = 900;
        $canvas = imagecreatetruecolor($w, $h);
        $bg = imagecolorallocate($canvas, 248, 250, 255);
        $navy = imagecolorallocate($canvas, 10, 17, 40);
        $cobalt = imagecolorallocate($canvas, 30, 58, 138);
        $muted = imagecolorallocate($canvas, 74, 85, 120);
        $border = imagecolorallocate($canvas, 210, 220, 242);

        imagefill($canvas, 0, 0, $bg);
        imagerectangle($canvas, 36, 36, $w - 36, $h - 36, $border);
        imagefilledrectangle($canvas, 36, 36, $w - 36, 120, $cobalt);

        $white = imagecolorallocate($canvas, 255, 255, 255);
        imagestring($canvas, 5, 64, 68, 'DOKUMEN PORTOFOLIO PDF — FKTP SMKN 1 CIMAHI (TERLINDUNGI)', $white);

        $lines = [
            'Judul Karya   : '.($portofolio->judul ?: '-'),
            'Kategori      : '.($portofolio->kategori ?: '-'),
            'Nama Berkas   : '.($portofolio->file_name ?: 'dokumen.pdf'),
            'Tahun         : '.($portofolio->tahun ? (string) $portofolio->tahun : '-'),
            'Peran         : '.($portofolio->peran ?: '-'),
            'Teknologi     : '.($portofolio->teknologi ?: '-'),
            '',
            'Ringkasan Karya:',
        ];

        $descWrapped = explode("\n", wordwrap(strip_tags((string) $portofolio->deskripsi), 88, "\n", true));
        $lines = array_merge($lines, array_slice($descWrapped, 0, 14));

        $y = 165;
        foreach ($lines as $idx => $line) {
            $color = $idx < 6 ? $navy : $muted;
            imagestring($canvas, 5, 64, $y, $line, $color);
            $y += 30;
        }

        $this->stampLogoWatermark($canvas, $w, $h);

        $absOut = Storage::disk('local')->path($relativeOutputPath);
        $dir = dirname($absOut);
        if (! is_dir($dir)) {
            mkdir($dir, 0755, true);
        }

        imagepng($canvas, $absOut, 6);
        imagedestroy($canvas);
    }

    /**
     * Tempelkan 1 logo FKTP besar di tengah + pola logo diagonal berulang secara transparan
     * (tanpa kotak latar putih) langsung ke piksel gambar.
     */
    private function stampLogoWatermark(GdImage $canvas, int $width, int $height): void
    {
        $logoRaw = @file_get_contents($this->logoPath());
        if ($logoRaw === false) {
            throw new RuntimeException('Logo FKTP gagal dibaca.');
        }

        $logo = @imagecreatefromstring($logoRaw);
        if (! $logo instanceof GdImage) {
            throw new RuntimeException('Logo FKTP bukan gambar valid.');
        }

        $logoW = imagesx($logo);
        $logoH = imagesy($logo);
        $aspect = $logoH / max(1, $logoW);

        imagealphablending($canvas, true);

        // 1. Pola logo diagonal berulang di seluruh gambar (opacity halus ~16%, tanpa latar putih)
        $tileW = max(90, (int) round(min($width, $height) * 0.18));
        $tileH = max(50, (int) round($tileW * $aspect));

        $smallLogo = $this->prepareTransparentLogo($logo, $logoW, $logoH, $tileW, $tileH, 0.16);
        $transparentBg = imagecolorallocatealpha($smallLogo, 255, 255, 255, 127);
        $rotated = imagerotate($smallLogo, 28, $transparentBg);
        imagedestroy($smallLogo);

        if ($rotated instanceof GdImage) {
            imagesavealpha($rotated, true);
            $rotW = imagesx($rotated);
            $rotH = imagesy($rotated);
            $stepX = (int) round($rotW * 1.65);
            $stepY = (int) round($rotH * 1.75);

            $row = 0;
            for ($y = -$rotH; $y < $height + $rotH; $y += max(90, $stepY)) {
                $offsetX = ($row % 2 === 1) ? (int) round($stepX / 2) : 0;
                for ($x = -$rotW + $offsetX; $x < $width + $rotW; $x += max(110, $stepX)) {
                    imagecopy($canvas, $rotated, $x, $y, 0, 0, $rotW, $rotH);
                }
                $row++;
            }
            imagedestroy($rotated);
        }

        // 2. Satu logo FKTP ukuran besar di tengah gambar (opacity halus ~22%, tanpa latar putih)
        $centerW = max(180, (int) round($width * 0.4));
        $centerH = max(100, (int) round($centerW * $aspect));

        $centerLogo = $this->prepareTransparentLogo($logo, $logoW, $logoH, $centerW, $centerH, 0.22);

        $destX = (int) round(($width - $centerW) / 2);
        $destY = (int) round(($height - $centerH) / 2);
        imagecopy($canvas, $centerLogo, $destX, $destY, 0, 0, $centerW, $centerH);

        imagedestroy($centerLogo);
        imagedestroy($logo);
    }

    /**
     * Ubah ukuran logo, hapus latar belakang putih, dan terapkan tingkat transparansi (0.0 - 1.0).
     */
    private function prepareTransparentLogo(
        GdImage $logo,
        int $srcW,
        int $srcH,
        int $dstW,
        int $dstH,
        float $opacity
    ): GdImage {
        $resized = imagecreatetruecolor($dstW, $dstH);
        imagealphablending($resized, false);
        imagesavealpha($resized, true);
        $clear = imagecolorallocatealpha($resized, 255, 255, 255, 127);
        imagefilledrectangle($resized, 0, 0, $dstW, $dstH, $clear);
        imagecopyresampled($resized, $logo, 0, 0, 0, 0, $dstW, $dstH, $srcW, $srcH);

        $targetAlpha = (int) round(127 - (127 * max(0.05, min(1.0, $opacity))));

        for ($y = 0; $y < $dstH; $y++) {
            for ($x = 0; $x < $dstW; $x++) {
                $rgba = imagecolorat($resized, $x, $y);
                $r = ($rgba >> 16) & 0xFF;
                $g = ($rgba >> 8) & 0xFF;
                $b = $rgba & 0xFF;

                // Hapus piksel latar putih agar tidak menimbulkan kotak buram
                if ($r >= 235 && $g >= 235 && $b >= 235) {
                    imagesetpixel($resized, $x, $y, $clear);

                    continue;
                }

                $col = imagecolorallocatealpha($resized, $r, $g, $b, $targetAlpha);
                imagesetpixel($resized, $x, $y, $col);
            }
        }

        return $resized;
    }
}
