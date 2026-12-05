<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;
use ZipArchive;

class DocxNewsParserService
{
    /**
     * Parse file upload (DOCX, XLSX, CSV, TXT) khusus untuk modul Berita.
     * Mendukung ekstraksi foto/gambar yang tertanam di dalam berkas Microsoft Word (.docx).
     *
     * @return array<int, array{
     *     judul: string,
     *     kategori: string,
     *     ringkasan: string,
     *     konten: string,
     *     gambar_utama: string,
     *     caption_gambar: string|null,
     *     is_published: bool,
     *     is_featured: bool
     * }>
     */
    public static function parse(UploadedFile $file): array
    {
        $extension = strtolower($file->getClientOriginalExtension());
        $realPath = $file->getRealPath();

        if ($extension === 'docx') {
            return self::parseDocxWithMedia($realPath);
        }

        if ($extension === 'xlsx') {
            $rows = ImportParserService::parseXlsx($realPath);

            return self::transformTableRows($rows);
        }

        $rows = ImportParserService::parseCsvOrTxt($realPath);

        return self::transformTableRows($rows);
    }

    /**
     * Mengekstrak artikel dan foto dari dokumen Word (.docx).
     */
    protected static function parseDocxWithMedia(string $filePath): array
    {
        $zip = new ZipArchive;
        if ($zip->open($filePath) !== true) {
            return [];
        }

        // 1. Ekstrak gambar yang tertanam di word/media/
        $extractedImages = [];
        for ($i = 0; $i < $zip->numFiles; $i++) {
            $entryName = $zip->getNameIndex($i);
            if (str_starts_with($entryName, 'word/media/')) {
                $fileContent = $zip->getFromIndex($i);
                if ($fileContent) {
                    $ext = pathinfo($entryName, PATHINFO_EXTENSION);
                    $filename = 'berita/imported_'.Str::random(12).'_'.date('YmdHis').'.'.($ext ?: 'jpg');
                    Storage::disk('public')->put($filename, $fileContent);
                    $extractedImages[] = Storage::url($filename);
                }
            }
        }

        // 2. Baca isi teks dari word/document.xml
        $xmlContent = $zip->getFromName('word/document.xml');
        $zip->close();

        if (! $xmlContent) {
            return [];
        }

        $xml = simplexml_load_string($xmlContent);
        if (! $xml) {
            return [];
        }

        $xml->registerXPathNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main');

        // Cek jika dokumen berisi tabel terstruktur (mirip format spreadsheet)
        $trNodes = $xml->xpath('//w:tbl//w:tr');
        if (! empty($trNodes) && count($trNodes) > 1) {
            $tableRows = [];
            foreach ($trNodes as $tr) {
                $cells = [];
                $tcNodes = $tr->xpath('.//w:tc');
                foreach ($tcNodes as $tc) {
                    $cellText = '';
                    foreach ($tc->xpath('.//w:t') as $t) {
                        $cellText .= (string) $t;
                    }
                    $cells[] = trim($cellText);
                }
                if (! empty($cells)) {
                    $tableRows[] = $cells;
                }
            }

            if (! empty($tableRows)) {
                $headers = array_map([ImportParserService::class, 'normalizeHeader'], array_shift($tableRows));
                $normalizedRows = [];
                foreach ($tableRows as $row) {
                    $rowMap = [];
                    foreach ($headers as $colIdx => $colName) {
                        if ($colName !== '') {
                            $rowMap[$colName] = $row[$colIdx] ?? '';
                        }
                    }
                    if (! empty(array_filter($rowMap))) {
                        $normalizedRows[] = $rowMap;
                    }
                }

                $articles = self::transformTableRows($normalizedRows);
                // Jika ada gambar hasil ekstraksi dan artikel belum memiliki gambar, pasangkan
                if (! empty($extractedImages) && ! empty($articles)) {
                    foreach ($articles as $idx => &$art) {
                        if (isset($extractedImages[$idx]) && empty($art['gambar_utama'])) {
                            $art['gambar_utama'] = $extractedImages[$idx];
                        }
                    }
                }

                return $articles;
            }
        }

        // Dokumen berupa artikel narasi (Paragraf demi paragraf)
        $pNodes = $xml->xpath('//w:p');
        $paragraphs = [];
        foreach ($pNodes as $p) {
            $pText = '';
            foreach ($p->xpath('.//w:t') as $t) {
                $pText .= (string) $t;
            }
            $pText = trim($pText);
            if ($pText !== '') {
                $paragraphs[] = $pText;
            }
        }

        if (empty($paragraphs)) {
            return [];
        }

        $judul = '';
        $kategori = '';
        $ringkasan = '';
        $bodyLines = [];

        foreach ($paragraphs as $idx => $line) {
            // Cek penanda eksplisit
            if (preg_match('/^(judul|title)\s*[:：]\s*(.+)$/i', $line, $matches)) {
                $judul = trim($matches[2]);

                continue;
            }
            if (preg_match('/^(kategori|category)\s*[:：]\s*(.+)$/i', $line, $matches)) {
                $kategori = trim($matches[2]);

                continue;
            }
            if (preg_match('/^(ringkasan|summary|lead)\s*[:：]\s*(.+)$/i', $line, $matches)) {
                $ringkasan = trim($matches[2]);

                continue;
            }

            // Jika belum ada judul, baris pertama adalah judul artikel
            if (empty($judul)) {
                $judul = $line;

                continue;
            }

            // Jika belum ada ringkasan dan kalimat cukup ringkas, jadikan ringkasan
            if (empty($ringkasan) && count($bodyLines) === 0 && mb_strlen($line) <= 250) {
                $ringkasan = $line;
            }

            $bodyLines[] = $line;
        }

        if (empty($judul)) {
            $judul = 'Berita Dokumentasi '.date('d F Y');
        }

        if (empty($ringkasan)) {
            $firstBody = ! empty($bodyLines) ? $bodyLines[0] : $judul;
            $ringkasan = Str::limit($firstBody, 160);
        }

        // Gambar utama dari berkas yang diekstrak
        $gambarUtama = ! empty($extractedImages)
            ? $extractedImages[0]
            : 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80';

        // Susun konten HTML yang rapi
        $kontenHtml = '';
        foreach ($bodyLines as $pText) {
            $kontenHtml .= '<p>'.htmlspecialchars($pText, ENT_QUOTES, 'UTF-8').'</p>'."\n";
        }

        // Jika ada foto tambahan dari docs, sisipkan ke dalam konten
        if (count($extractedImages) > 1) {
            $kontenHtml .= '<div class="my-6 grid grid-cols-1 md:grid-cols-2 gap-4">'."\n";
            for ($k = 1; $k < count($extractedImages); $k++) {
                $extraImg = $extractedImages[$k];
                $kontenHtml .= '  <figure class="rounded-2xl overflow-hidden border border-slate-200">'."\n";
                $kontenHtml .= '    <img src="'.htmlspecialchars($extraImg, ENT_QUOTES, 'UTF-8').'" alt="Lampiran Foto Dokumen '.($k).'" class="w-full h-auto object-cover" />'."\n";
                $kontenHtml .= '  </figure>'."\n";
            }
            $kontenHtml .= '</div>'."\n";
        }

        if (empty(trim($kontenHtml))) {
            $kontenHtml = '<p>'.htmlspecialchars($ringkasan, ENT_QUOTES, 'UTF-8').'</p>';
        }

        return [
            [
                'judul' => $judul,
                'kategori' => $kategori ?: 'Kegiatan & Acara',
                'ringkasan' => $ringkasan,
                'konten' => $kontenHtml,
                'gambar_utama' => $gambarUtama,
                'caption_gambar' => 'Foto dokumentasi dari berkas Word (.docx)',
                'is_published' => true,
                'is_featured' => false,
            ],
        ];
    }

    /**
     * Transformasi baris data tabel hasil impor (dari CSV / XLSX / Tabel DOCX).
     *
     * @param  array<int, array<string, string>>  $rows
     */
    protected static function transformTableRows(array $rows): array
    {
        $articles = [];

        foreach ($rows as $row) {
            $getVal = function ($keys) use ($row) {
                foreach ((array) $keys as $k) {
                    if (isset($row[$k]) && trim((string) $row[$k]) !== '') {
                        return trim((string) $row[$k]);
                    }
                }

                return '';
            };

            $judul = $getVal(['judul', 'title', 'nama_berita']);
            if (empty($judul)) {
                continue;
            }

            $kategori = $getVal(['kategori', 'kategori_berita', 'category']) ?: 'Kegiatan & Acara';
            $ringkasan = $getVal(['ringkasan', 'summary', 'deskripsi_singkat']);
            $konten = $getVal(['konten', 'isi', 'content', 'isi_berita']);

            if (empty($konten)) {
                $konten = $ringkasan ?: $judul;
            }
            if (empty($ringkasan)) {
                $ringkasan = Str::limit(strip_tags($konten), 160);
            }

            $gambarUtama = $getVal(['gambar_url', 'gambar', 'image_url', 'image', 'foto']);
            if (empty($gambarUtama)) {
                $gambarUtama = 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=1200&q=80';
            }

            $caption = $getVal(['caption', 'caption_gambar']) ?: null;
            $isPublishedRaw = $getVal(['diterbitkan', 'is_published', 'status', 'publish']);
            $isPublished = in_array(strtolower($isPublishedRaw), ['1', 'true', 'ya', 'yes', 'tayang', 'published']) || $isPublishedRaw === '';

            $isFeaturedRaw = $getVal(['featured', 'is_featured', 'unggulan']);
            $isFeatured = in_array(strtolower($isFeaturedRaw), ['1', 'true', 'ya', 'yes', 'featured']);

            $articles[] = [
                'judul' => $judul,
                'kategori' => $kategori,
                'ringkasan' => $ringkasan,
                'konten' => $konten,
                'gambar_utama' => $gambarUtama,
                'caption_gambar' => $caption,
                'is_published' => $isPublished,
                'is_featured' => $isFeatured,
            ];
        }

        return $articles;
    }

    /**
     * Download template Word (.docx) contoh untuk impor berita lengkap.
     */
    public static function downloadDocxTemplate(): StreamedResponse
    {
        $headers = [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'Content-Disposition' => 'attachment; filename="Template-Impor-Berita-FKTP.docx"',
        ];

        return response()->stream(function () {
            // Bangun file DOCX minimal yang valid secara in-memory menggunakan ZipArchive
            $tempFile = tempnam(sys_get_temp_dir(), 'docx_tpl_');
            $zip = new ZipArchive;
            $zip->open($tempFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);

            $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>');

            $zip->addFromString('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>');

            $documentXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">
  <w:body>
    <w:p>
      <w:pPr><w:b/></w:pPr>
      <w:r><w:t>Judul: Tim Robotika FKTP Raih Medali Emas Kompetisi Inovasi Teknologi 2026</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:t>Kategori: Prestasi &amp; Juara</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:t>Ringkasan: Delegasi siswa FKTP berhasil meraih juara pertama dalam kompetisi robotika tingkat nasional dengan proyek inovasi sistem monitoring otomatis.</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:t>Konten:</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:t>Pada ajang kompetisi sains dan teknologi tahun 2026 yang berlangsung di Jakarta, tim robotika FKTP mempersembahkan prototipe inovatif berbasis sensor cerdas dan IoT. Didampingi oleh mentor pembina, para anggota tim sukses mempresentasikan cara kerja alat di hadapan dewan juri universitas ternama.</w:t></w:r>
    </w:p>
    <w:p>
      <w:r><w:t>Keberhasilan ini membuktikan komitmen organisasi FKTP dalam mengasah bakat minat anggota di bidang riset teknologi terapan. Prestasi ini diharapkan dapat memotivasi seluruh siswa untuk terus berinovasi dan berkarya.</w:t></w:r>
    </w:p>
  </w:body>
</w:document>';

            $zip->addFromString('word/document.xml', $documentXml);
            $zip->close();

            readfile($tempFile);
            @unlink($tempFile);
        }, 200, $headers);
    }

    /**
     * Ekspor seluruh artikel berita ke dokumen Microsoft Word (.docx).
     */
    public static function exportDocx(iterable $beritaList): StreamedResponse
    {
        $headers = [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'Content-Disposition' => 'attachment; filename="Data-Berita-FKTP-'.date('Ymd-His').'.docx"',
        ];

        return response()->stream(function () use ($beritaList) {
            $tempFile = tempnam(sys_get_temp_dir(), 'docx_export_');
            $zip = new ZipArchive;
            $zip->open($tempFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);

            $zip->addFromString('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="xml" ContentType="application/xml"/>
  <Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>
</Types>');

            $zip->addFromString('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>
</Relationships>');

            $bodyXml = '<w:p><w:r><w:rPr><w:b/><w:sz w:val="36"/></w:rPr><w:t>ARSIP BERITA &amp; PUBLIKASI RESMI FKTP 2026</w:t></w:r></w:p>';
            $bodyXml .= '<w:p><w:r><w:rPr><w:i/><w:color w:val="666666"/></w:rPr><w:t>Dicetak pada: '.date('d F Y, H:i').' WIB</w:t></w:r></w:p>';
            $bodyXml .= '<w:p><w:r><w:t>-----------------------------------------------------------------------------------------</w:t></w:r></w:p>';

            $num = 1;
            foreach ($beritaList as $item) {
                $judul = htmlspecialchars($item->judul ?? 'Tanpa Judul');
                $kategori = htmlspecialchars($item->kategori?->nama ?? 'Umum');
                $penulis = htmlspecialchars($item->penulis?->name ?? 'Admin');
                $tanggal = $item->published_at ? $item->published_at->format('d/m/Y') : $item->created_at->format('d/m/Y');
                $ringkasan = htmlspecialchars($item->ringkasan ?? '');
                $kontenRaw = strip_tags($item->konten ?? '');
                $konten = htmlspecialchars($kontenRaw);

                $bodyXml .= "<w:p><w:pPr><w:b/></w:pPr><w:r><w:rPr><w:b/><w:sz w:val=\"28\"/></w:rPr><w:t>{$num}. {$judul}</w:t></w:r></w:p>";
                $bodyXml .= "<w:p><w:r><w:rPr><w:color w:val=\"0054D6\"/><w:b/></w:rPr><w:t>Kategori: {$kategori} | Penulis: {$penulis} | Tanggal: {$tanggal}</w:t></w:r></w:p>";
                if (! empty($ringkasan)) {
                    $bodyXml .= "<w:p><w:r><w:rPr><w:i/></w:rPr><w:t>Ringkasan: {$ringkasan}</w:t></w:r></w:p>";
                }
                $bodyXml .= "<w:p><w:r><w:t>{$konten}</w:t></w:r></w:p>";
                $bodyXml .= '<w:p><w:r><w:color w:val="CCCCCC"/><w:t>_________________________________________________________________________________________</w:t></w:r></w:p>';
                $num++;
            }

            $documentXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
                .'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
                .'<w:body>'
                .$bodyXml
                .'</w:body>'
                .'</w:document>';

            $zip->addFromString('word/document.xml', $documentXml);
            $zip->close();

            readfile($tempFile);
            @unlink($tempFile);
        }, 200, $headers);
    }
}
