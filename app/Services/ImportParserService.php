<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Symfony\Component\HttpFoundation\StreamedResponse;
use ZipArchive;

class ImportParserService
{
    /**
     * Parse uploaded file (CSV, XLSX, DOCX, TXT) into normalized array of rows.
     *
     * @return array<int, array<string, string>>
     */
    public static function parse(UploadedFile $file): array
    {
        $extension = strtolower($file->getClientOriginalExtension());
        $path = $file->getRealPath();

        return match ($extension) {
            'xlsx' => self::parseXlsx($path),
            'docx' => self::parseDocx($path),
            default => self::parseCsvOrTxt($path),
        };
    }

    /**
     * Parse CSV or delimited TXT file.
     *
     * @return array<int, array<string, string>>
     */
    public static function parseCsvOrTxt(string $filePath): array
    {
        $content = file_get_contents($filePath);
        if (! $content) {
            return [];
        }

        // Remove UTF-8 BOM if present
        if (str_starts_with($content, "\xEF\xBB\xBF")) {
            $content = substr($content, 3);
        }

        $lines = preg_split('/\r\n|\r|\n/', trim($content));
        if (empty($lines)) {
            return [];
        }

        // Detect delimiter: comma, semicolon, or tab
        $firstLine = $lines[0];
        $delimiters = [',', ';', "\t", '|'];
        $bestDelimiter = ',';
        $maxCount = 0;
        foreach ($delimiters as $delim) {
            $count = substr_count($firstLine, $delim);
            if ($count > $maxCount) {
                $maxCount = $count;
                $bestDelimiter = $delim;
            }
        }

        $headers = [];
        $rows = [];

        foreach ($lines as $index => $line) {
            if (trim($line) === '') {
                continue;
            }

            $cells = str_getcsv($line, $bestDelimiter);
            $cells = array_map(fn ($val) => trim((string) $val), $cells);

            if ($index === 0 || empty($headers)) {
                $headers = array_map([self::class, 'normalizeHeader'], $cells);

                continue;
            }

            $row = [];
            foreach ($headers as $colIdx => $colName) {
                if ($colName !== '') {
                    $row[$colName] = $cells[$colIdx] ?? '';
                }
            }

            if (self::rowHasData($row)) {
                $rows[] = $row;
            }
        }

        return $rows;
    }

    /**
     * Parse XLSX file natively using ZipArchive and XML parsing.
     *
     * @return array<int, array<string, string>>
     */
    public static function parseXlsx(string $filePath): array
    {
        $zip = new ZipArchive;
        if ($zip->open($filePath) !== true) {
            return self::parseCsvOrTxt($filePath);
        }

        // Read shared strings if present
        $sharedStrings = [];
        $stringsXmlContent = $zip->getFromName('xl/sharedStrings.xml');
        if ($stringsXmlContent) {
            $xml = simplexml_load_string($stringsXmlContent);
            if ($xml) {
                foreach ($xml->si as $val) {
                    if (isset($val->t)) {
                        $sharedStrings[] = (string) $val->t;
                    } elseif (isset($val->r)) {
                        $text = '';
                        foreach ($val->r as $run) {
                            $text .= (string) $run->t;
                        }
                        $sharedStrings[] = $text;
                    } else {
                        $sharedStrings[] = '';
                    }
                }
            }
        }

        // Read first sheet
        $sheetXmlContent = $zip->getFromName('xl/worksheets/sheet1.xml');
        $zip->close();

        if (! $sheetXmlContent) {
            return [];
        }

        $sheetXml = simplexml_load_string($sheetXmlContent);
        if (! $sheetXml || ! isset($sheetXml->sheetData->row)) {
            return [];
        }

        $rawRows = [];
        foreach ($sheetXml->sheetData->row as $rowNode) {
            $rowValues = [];
            foreach ($rowNode->c as $cell) {
                $coord = (string) $cell['r'];
                $colLetter = preg_replace('/[0-9]/', '', $coord);
                $colIndex = 0;
                for ($l = 0; $l < strlen($colLetter); $l++) {
                    $colIndex = $colIndex * 26 + (ord(strtoupper($colLetter[$l])) - ord('A') + 1);
                }
                $colIndex -= 1; // 0-indexed column

                $type = (string) $cell['t'];
                $val = '';

                if ($type === 's' && isset($cell->v)) {
                    $idx = (int) $cell->v;
                    $val = $sharedStrings[$idx] ?? '';
                } elseif ($type === 'inlineStr' || isset($cell->is)) {
                    $val = (string) ($cell->is->t ?? '');
                } elseif (isset($cell->v)) {
                    $val = (string) $cell->v;
                }

                $rowValues[$colIndex] = trim($val);
            }

            if (! empty($rowValues)) {
                $maxCol = max(array_keys($rowValues));
                $fullRow = [];
                for ($c = 0; $c <= $maxCol; $c++) {
                    $fullRow[$c] = $rowValues[$c] ?? '';
                }
                $rawRows[] = $fullRow;
            }
        }

        if (empty($rawRows)) {
            return [];
        }

        $headers = array_map([self::class, 'normalizeHeader'], array_shift($rawRows));
        $rows = [];

        foreach ($rawRows as $cells) {
            $row = [];
            foreach ($headers as $colIdx => $colName) {
                if ($colName !== '') {
                    $row[$colName] = $cells[$colIdx] ?? '';
                }
            }
            if (self::rowHasData($row)) {
                $rows[] = $row;
            }
        }

        return $rows;
    }

    /**
     * Parse DOCX file natively using ZipArchive and extracting table rows from word/document.xml.
     *
     * @return array<int, array<string, string>>
     */
    public static function parseDocx(string $filePath): array
    {
        $zip = new ZipArchive;
        if ($zip->open($filePath) !== true) {
            return [];
        }

        $xmlContent = $zip->getFromName('word/document.xml');
        $zip->close();

        if (! $xmlContent) {
            return [];
        }

        // Load XML and find tables
        $xml = simplexml_load_string($xmlContent);
        if (! $xml) {
            return [];
        }

        $xml->registerXPathNamespace('w', 'http://schemas.openxmlformats.org/wordprocessingml/2006/main');

        // Extract table rows
        $trNodes = $xml->xpath('//w:tbl//w:tr');
        if (empty($trNodes)) {
            // If no table, try paragraph lines
            $pNodes = $xml->xpath('//w:p');
            $lines = [];
            foreach ($pNodes as $p) {
                $text = '';
                foreach ($p->xpath('.//w:t') as $t) {
                    $text .= (string) $t;
                }
                if (trim($text) !== '') {
                    $lines[] = trim($text);
                }
            }

            return self::parseCsvOrTxtFromString(implode("\n", $lines));
        }

        $rawRows = [];
        foreach ($trNodes as $tr) {
            $cells = [];
            $tcNodes = $tr->xpath('.//w:tc');
            foreach ($tcNodes as $tc) {
                $cellText = '';
                $tNodes = $tc->xpath('.//w:t');
                foreach ($tNodes as $t) {
                    $cellText .= (string) $t;
                }
                $cells[] = trim($cellText);
            }
            if (! empty($cells)) {
                $rawRows[] = $cells;
            }
        }

        if (empty($rawRows)) {
            return [];
        }

        $headers = array_map([self::class, 'normalizeHeader'], array_shift($rawRows));
        $rows = [];

        foreach ($rawRows as $cells) {
            $row = [];
            foreach ($headers as $colIdx => $colName) {
                if ($colName !== '') {
                    $row[$colName] = $cells[$colIdx] ?? '';
                }
            }
            if (self::rowHasData($row)) {
                $rows[] = $row;
            }
        }

        return $rows;
    }

    private static function parseCsvOrTxtFromString(string $content): array
    {
        $temp = tmpfile();
        fwrite($temp, $content);
        $meta = stream_get_meta_data($temp);
        $rows = self::parseCsvOrTxt($meta['uri']);
        fclose($temp);

        return $rows;
    }

    /**
     * Normalize column headers to lowercase snake_case standard keys.
     */
    public static function normalizeHeader(string $header): string
    {
        // Strip UTF-8 BOM if present
        $header = preg_replace('/^\xEF\xBB\xBF/', '', $header);
        $header = preg_replace('/[\x{FEFF}\x{200B}\x{200C}\x{200D}]/u', '', $header);

        $h = strtolower(trim($header));
        // Remove non-breaking space & control characters
        $h = preg_replace('/[\x00-\x1F\x7F\xC2\xA0]/u', ' ', $h);
        // Replace all sequences of non-alphanumeric characters with a single underscore
        $h = preg_replace('/[^a-z0-9]+/i', '_', $h);
        $h = trim($h, '_');

        return match ($h) {
            'nama', 'nama_lengkap', 'name', 'full_name', 'nama_siswa', 'siswa', 'anggota' => 'name',
            'email', 'surel', 'e_mail', 'alamat_email', 'mail', 'email_opsional', 'surel_opsional' => 'email',
            'no_hp', 'no_whatsapp', 'telepon', 'whatsapp', 'phone', 'hp', 'wa', 'nomor_hp', 'nomor_whatsapp', 'kontak', 'no_telp', 'handphone', 'no_hp_opsional', 'no_whatsapp_opsional', 'whatsapp_opsional', 'wa_opsional' => 'no_hp',
            'kelas', 'tingkat', 'rombel', 'grade', 'class' => 'kelas',
            'jurusan', 'program_studi', 'prodi', 'keahlian', 'kompetensi' => 'jurusan',
            'nama', 'nama_lengkap', 'name', 'full_name', 'nama_siswa', 'siswa', 'anggota', 'nama_peserta', 'nama_anggota' => 'name',
            'email', 'surel', 'e_mail', 'alamat_email', 'mail', 'email_opsional', 'surel_opsional', 'alamat_email_opsional', 'e_mail_opsional' => 'email',
            'no_hp', 'no_whatsapp', 'telepon', 'whatsapp', 'phone', 'hp', 'wa', 'nomor_hp', 'nomor_whatsapp', 'kontak', 'no_telp', 'handphone', 'no_hp_opsional', 'no_whatsapp_opsional', 'whatsapp_opsional', 'wa_opsional', 'nomor_hp_opsional', 'nomor_whatsapp_opsional', 'kontak_opsional', 'no_telepon', 'no_telepon_opsional' => 'no_hp',
            'kelas', 'tingkat', 'rombel', 'grade', 'class', 'kelas_rombel' => 'kelas',
            'jurusan', 'program_studi', 'prodi', 'keahlian', 'kompetensi', 'paket_keahlian', 'peminatan' => 'jurusan',
            'divisi', 'bidang', 'divisi_minat', 'divisi_pengurus', 'pilihan_divisi' => 'divisi',
            'jabatan', 'posisi', 'role_jabatan', 'role', 'peran' => 'jabatan',
            'angkatan_fktp', 'angkatan', 'no_angkatan', 'angkatan_ekskul' => 'angkatan_fktp',
            'angkatan_sekolah', 'angkatan_smk', 'sekolah' => 'angkatan_sekolah',
            'tahun_kelulusan', 'lulus', 'tahun_lulus', 'kelulusan' => 'tahun_kelulusan',
            'password', 'kata_sandi', 'sandi', 'password_opsional' => 'password',
            'minat', 'minat_bakat', 'alasan', 'alasan_gabung', 'keahlian_bakat', 'keterangan' => 'minat_bakat',
            default => $h,
        };
    }

    private static function rowHasData(array $row): bool
    {
        foreach ($row as $val) {
            if (trim((string) $val) !== '') {
                return true;
            }
        }

        return false;
    }

    /**
     * Generate template download response for Anggota or Pengurus.
     */
    public static function downloadTemplate(string $type, string $format = 'csv'): StreamedResponse
    {
        $isPengurus = $type === 'pengurus';

        if ($format === 'docx') {
            return self::generateDocxTemplate($isPengurus);
        }

        return self::generateCsvTemplate($isPengurus);
    }

    /**
     * Generate Excel-compatible UTF-8 CSV template.
     */
    private static function generateCsvTemplate(bool $isPengurus): StreamedResponse
    {
        $filename = $isPengurus
            ? 'template_impor_pengurus_fktp.csv'
            : 'template_impor_anggota_fktp.csv';

        if ($isPengurus) {
            $headers = ['Nama Lengkap', 'Email', 'No. WhatsApp', 'Divisi', 'Jabatan', 'Kelas', 'Jurusan'];
            $samples = [
                ['Ahmad Fauzan', 'fauzan@fktp.sch.id', '081234567891', 'Inti', 'Ketua', 'XI MIPA 1', 'MIPA'],
                ['Siti Rahmawati', 'rahma@fktp.sch.id', '081234567892', 'Inti', 'Sekretaris', 'XI RPL 2', 'RPL'],
                ['Budi Wicaksono', 'budi@fktp.sch.id', '081234567893', 'Media', 'Koordinator Divisi', 'XI DKV 1', 'DKV'],
                ['Citra Dewi', 'citra@fktp.sch.id', '081234567894', 'Acara', 'Anggota Divisi', 'X RPL 1', 'RPL'],
                ['Reza Pratama', 'reza@fktp.sch.id', '081234567895', 'Pendidikan', 'Koordinator Divisi', 'XI TKJ 1', 'TKJ'],
                ['Dina Lestari', 'dina@fktp.sch.id', '081234567896', 'Humas', 'Anggota Divisi', 'X MIPA 2', 'MIPA'],
            ];
        } else {
            $headers = ['Nama Lengkap', 'Email (Opsional)', 'No. WhatsApp (Opsional)', 'Angkatan FKTP', 'Angkatan Sekolah', 'Jurusan', 'Tahun Kelulusan', 'Password (Opsional)'];
            $samples = [
                ['Muhammad Rizky', 'rizky@gmail.com', '081298765431', '1', '51', 'Sistem Informasi Jaringan dan Aplikasi (SIJA)', '2030', ''],
                ['Anisa Fitri', '-', '-', '1', '51', 'Rekayasa Perangkat Lunak (RPL)', '2029', ''],
                ['Bayu Pratama', 'bayu@gmail.com', '081298765433', '2', '52', 'Teknik Mekatronika (MEKA)', '2031', 'rahasia123'],
            ];
        }

        return response()->streamDownload(function () use ($headers, $samples) {
            $handle = fopen('php://output', 'w');
            // Write UTF-8 BOM so Excel opens with proper Indonesian characters
            fwrite($handle, "\xEF\xBB\xBF");

            fputcsv($handle, $headers, ';');
            foreach ($samples as $sample) {
                fputcsv($handle, $sample, ';');
            }
            fclose($handle);
        }, $filename, [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }

    /**
     * Generate Word .docx template with a formatted table.
     */
    private static function generateDocxTemplate(bool $isPengurus): StreamedResponse
    {
        $filename = $isPengurus
            ? 'template_impor_pengurus_fktp.docx'
            : 'template_impor_anggota_fktp.docx';

        $title = $isPengurus
            ? 'TEMPLATE IMPOR DATA PENGURUS FKTP'
            : 'TEMPLATE IMPOR DATA ANGGOTA FKTP';

        $note = $isPengurus
            ? 'Pilihan Divisi: Media, Acara, Pendidikan, Humas, Inti. Pilihan Jabatan Inti: Ketua, Wakil Ketua, Sekretaris, Bendahara, OSIS.'
            : 'Isi tabel di bawah ini dengan data anggota FKTP baru. Email dan No. WhatsApp bersifat opsional (dapat diisi dengan tanda - jika belum ada). Akun username & password akan digenerate otomatis.';

        if ($isPengurus) {
            $headers = ['Nama Lengkap', 'Email', 'No. WhatsApp', 'Divisi', 'Jabatan', 'Kelas', 'Jurusan'];
            $sampleRows = [
                ['Ahmad Fauzan', 'fauzan@fktp.sch.id', '081234567891', 'Inti', 'Ketua', 'XI MIPA 1', 'MIPA'],
                ['Siti Rahmawati', 'rahma@fktp.sch.id', '081234567892', 'Inti', 'Sekretaris', 'XI RPL 2', 'RPL'],
                ['Budi Wicaksono', 'budi@fktp.sch.id', '081234567893', 'Media', 'Koordinator Divisi', 'XI DKV 1', 'DKV'],
                ['Citra Dewi', 'citra@fktp.sch.id', '081234567894', 'Acara', 'Anggota Divisi', 'X RPL 1', 'RPL'],
            ];
        } else {
            $headers = ['Nama Lengkap', 'Email (Opsional)', 'No. WhatsApp (Opsional)', 'Angkatan FKTP', 'Angkatan Sekolah', 'Jurusan', 'Tahun Kelulusan', 'Password (Opsional)'];
            $sampleRows = [
                ['Muhammad Rizky', 'rizky@gmail.com', '081298765431', '1', '51', 'Sistem Informasi Jaringan dan Aplikasi (SIJA)', '2030', ''],
                ['Anisa Fitri', '-', '-', '1', '51', 'Rekayasa Perangkat Lunak (RPL)', '2029', ''],
            ];
        }

        // Build document XML
        $tableRowsXml = '<w:tr><w:trPr><w:tblHeader/></w:trPr>';
        foreach ($headers as $h) {
            $tableRowsXml .= '<w:tc><w:p><w:r><w:rPr><w:b/></w:rPr><w:t>'.htmlspecialchars($h).'</w:t></w:r></w:p></w:tc>';
        }
        $tableRowsXml .= '</w:tr>';

        foreach ($sampleRows as $row) {
            $tableRowsXml .= '<w:tr>';
            foreach ($row as $cell) {
                $tableRowsXml .= '<w:tc><w:p><w:r><w:t>'.htmlspecialchars($cell).'</w:t></w:r></w:p></w:tc>';
            }
            $tableRowsXml .= '</w:tr>';
        }

        $documentXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">'
            .'<w:body>'
            .'<w:p><w:r><w:rPr><w:b/><w:sz w:val="32"/></w:rPr><w:t>'.htmlspecialchars($title).'</w:t></w:r></w:p>'
            .'<w:p><w:r><w:rPr><w:i/><w:color w:val="555555"/></w:rPr><w:t>'.htmlspecialchars($note).'</w:t></w:r></w:p>'
            .'<w:tbl>'
            .'<w:tblPr><w:tblBorders>'
            .'<w:top w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>'
            .'<w:left w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>'
            .'<w:bottom w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>'
            .'<w:right w:val="single" w:sz="4" w:space="0" w:color="CCCCCC"/>'
            .'<w:insideH w:val="single" w:sz="4" w:space="0" w:color="EEEEEE"/>'
            .'<w:insideV w:val="single" w:sz="4" w:space="0" w:color="EEEEEE"/>'
            .'</w:tblBorders></w:tblPr>'
            .$tableRowsXml
            .'</w:tbl>'
            .'</w:body>'
            .'</w:document>';

        $contentTypesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
            .'<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
            .'<Default Extension="xml" ContentType="application/xml"/>'
            .'<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>'
            .'</Types>';

        $relsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
            .'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            .'<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>'
            .'</Relationships>';

        return response()->streamDownload(function () use ($documentXml, $contentTypesXml, $relsXml) {
            $tempFile = tempnam(sys_get_temp_dir(), 'docx_');
            $zip = new ZipArchive;
            $zip->open($tempFile, ZipArchive::CREATE | ZipArchive::OVERWRITE);
            $zip->addFromString('[Content_Types].xml', $contentTypesXml);
            $zip->addFromString('_rels/.rels', $relsXml);
            $zip->addFromString('word/document.xml', $documentXml);
            $zip->close();

            readfile($tempFile);
            @unlink($tempFile);
        }, $filename, [
            'Content-Type' => 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
        ]);
    }
}
