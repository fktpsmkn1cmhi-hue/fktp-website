<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Rekapitulasi Berita & Publikasi - FKTP</title>
    <style>
        @page {
            margin: 15mm 12mm 15mm 12mm;
            size: A4 portrait;
        }
        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        }
        body {
            color: #1e293b;
            font-size: 11px;
            line-height: 1.4;
            background: #ffffff;
        }
        .header-table {
            width: 100%;
            border-bottom: 3px double #0054d6;
            padding-bottom: 12px;
            margin-bottom: 15px;
        }
        .header-table td {
            vertical-align: middle;
        }
        .logo-box {
            width: 60px;
            height: 60px;
            background-color: #0054d6;
            color: #ffffff;
            font-size: 20px;
            font-weight: bold;
            text-align: center;
            line-height: 60px;
            border-radius: 8px;
        }
        .header-title h1 {
            font-size: 16px;
            font-weight: bold;
            color: #0054d6;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 2px;
        }
        .header-title h2 {
            font-size: 12px;
            font-weight: bold;
            color: #334155;
            margin-bottom: 2px;
        }
        .header-title p {
            font-size: 9px;
            color: #64748b;
        }
        .meta-table {
            width: 100%;
            margin-bottom: 15px;
            font-size: 10px;
        }
        .meta-table td {
            padding: 2px 4px;
        }
        .badge {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 4px;
            font-size: 9px;
            font-weight: bold;
        }
        .badge-published {
            background-color: #dcfce7;
            color: #166534;
        }
        .badge-draft {
            background-color: #fef3c7;
            color: #92400e;
        }
        .article-card {
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 10px 12px;
            margin-bottom: 12px;
            page-break-inside: avoid;
        }
        .article-title {
            font-size: 13px;
            font-weight: bold;
            color: #0f172a;
            margin-bottom: 4px;
        }
        .article-meta {
            font-size: 9px;
            color: #64748b;
            margin-bottom: 6px;
        }
        .article-summary {
            font-size: 10px;
            font-style: italic;
            color: #475569;
            margin-bottom: 6px;
            border-left: 2px solid #0054d6;
            padding-left: 6px;
        }
        .article-content {
            font-size: 10px;
            color: #334155;
            line-height: 1.5;
        }
        .footer {
            margin-top: 20px;
            font-size: 9px;
            color: #94a3b8;
            text-align: center;
            border-top: 1px solid #e2e8f0;
            padding-top: 8px;
        }
    </style>
</head>
<body>
    <table class="header-table">
        <tr>
            <td style="width: 70px;">
                <div class="logo-box">FKTP</div>
            </td>
            <td class="header-title">
                <h1>FORUM KANCAH TEKNOLOGI PEMBANGUNAN BANDUNG (FKTP)</h1>
                <h2>ARSIP PUBLIKASI & BERITA RESMI ORGANISASI</h2>
                <p>Website: fktp-bandung.sch.id | Sistem Administrasi & Arsip Digital Siswa Periode 2026</p>
            </td>
        </tr>
    </table>

    <table class="meta-table">
        <tr>
            <td style="width: 15%;"><strong>Waktu Cetak</strong></td>
            <td style="width: 35%;">: {{ $generatedAt }}</td>
            <td style="width: 15%;"><strong>Dicetak Oleh</strong></td>
            <td style="width: 35%;">: {{ $officerName }}</td>
        </tr>
        <tr>
            <td><strong>Total Berita</strong></td>
            <td>: {{ count($beritaList) }} Artikel</td>
            <td><strong>Status</strong></td>
            <td>: Dokumen Resmi Ekspor PDF</td>
        </tr>
    </table>

    @forelse($beritaList as $index => $item)
        <div class="article-card">
            <table style="width: 100%; margin-bottom: 4px;">
                <tr>
                    <td style="vertical-align: top;">
                        <div class="article-title">{{ $index + 1 }}. {{ $item->judul }}</div>
                    </td>
                    <td style="text-align: right; vertical-align: top; width: 100px;">
                        @if($item->is_published)
                            <span class="badge badge-published">Diterbitkan</span>
                        @else
                            <span class="badge badge-draft">Draft</span>
                        @endif
                    </td>
                </tr>
            </table>

            <div class="article-meta">
                <strong>Kategori:</strong> {{ $item->kategori?->nama ?? 'Umum' }} &bull;
                <strong>Penulis:</strong> {{ $item->penulis?->name ?? 'Admin FKTP' }} &bull;
                <strong>Tanggal:</strong> {{ $item->published_at ? $item->published_at->format('d/m/Y') : $item->created_at->format('d/m/Y') }} &bull;
                <strong>Estimasi Baca:</strong> {{ $item->estimasi_baca ?? '2 Menit Baca' }}
            </div>

            @if(!empty($item->ringkasan))
                <div class="article-summary">
                    {{ $item->ringkasan }}
                </div>
            @endif

            <div class="article-content">
                {{ Str::limit(strip_tags($item->konten), 400) }}
            </div>
        </div>
    @empty
        <div style="text-align: center; padding: 30px; color: #94a3b8;">
            Belum ada berita yang diterbitkan.
        </div>
    @endforelse

    <div class="footer">
        Dicetak secara otomatis dari Website Resmi FKTP SMKN 1 Cimahi Periode 2026. Seluruh hak cipta dilindungi.
    </div>
</body>
</html>

