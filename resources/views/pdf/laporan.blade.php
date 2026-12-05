<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Rekapitulasi Laporan Kegiatan - FKTP</title>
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
        .meta-box {
            width: 100%;
            background-color: #f1f5f9;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 8px 12px;
            margin-bottom: 15px;
        }
        .meta-table {
            width: 100%;
            font-size: 10px;
        }
        .meta-table td {
            padding: 2px 0;
        }
        .data-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 10px;
            margin-bottom: 20px;
        }
        .data-table th {
            background-color: #0054d6;
            color: #ffffff;
            padding: 7px 6px;
            text-align: left;
            font-weight: bold;
            border: 1px solid #0054d6;
            font-size: 9.5px;
        }
        .data-table td {
            padding: 6px;
            border: 1px solid #e2e8f0;
            vertical-align: top;
        }
        .data-table tr:nth-child(even) td {
            background-color: #f8fafc;
        }
        .badge {
            display: inline-block;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 8.5px;
            font-weight: bold;
        }
        .signatures {
            width: 100%;
            margin-top: 25px;
            page-break-inside: avoid;
        }
        .signatures td {
            width: 50%;
            vertical-align: top;
            font-size: 10px;
        }
        .footer-note {
            margin-top: 20px;
            padding-top: 10px;
            border-top: 1px solid #e2e8f0;
            font-size: 8.5px;
            color: #94a3b8;
            text-align: center;
        }
    </style>
</head>
<body>
    <!-- Kop Surat FKTP -->
    <table class="header-table">
        <tr>
            <td style="width: 70px;">
                <div class="logo-box">FKTP</div>
            </td>
            <td>
                <div class="header-title">
                    <h1>Forum Kancah Teknologi Pembangunan Bandung (FKTP)</h1>
                    <h2>Rekapitulasi Laporan Pelaksanaan Kegiatan & Pertemuan</h2>
                    <p>Lembar Pertanggungjawaban (LPJ), Evaluasi Kendala, & Rekomendasi Program</p>
                </div>
            </td>
            <td style="width: 140px; text-align: right; font-size: 9px; color: #64748b;">
                <strong>FORMAT: LPJ RESMI</strong><br>
                Tanggal: {{ date('d F Y') }}
            </td>
        </tr>
    </table>

    <!-- Info Metadata -->
    <div class="meta-box">
        <table class="meta-table">
            <tr>
                <td style="width: 18%;"><strong>Total Laporan:</strong></td>
                <td style="width: 32%;">{{ count($laporanList ?? []) }} Laporan Terdata</td>
                <td style="width: 18%;"><strong>Tanggal Unduh:</strong></td>
                <td style="width: 32%;">{{ $generatedAt ?? date('d F Y, H:i') }} WIB</td>
            </tr>
            <tr>
                <td><strong>Petugas Unduh:</strong></td>
                <td>{{ $officerName ?? 'Administrator' }}</td>
                <td><strong>Status Dokumen:</strong></td>
                <td>Arsip Resmi Terverifikasi</td>
            </tr>
        </table>
    </div>

    <!-- Tabel Data Laporan -->
    <table class="data-table">
        <thead>
            <tr>
                <th style="width: 25px; text-align: center;">No</th>
                <th style="width: 120px;">Nama Kegiatan</th>
                <th style="width: 80px;">Pengunggah</th>
                <th>Ringkasan Pelaksanaan</th>
                <th style="width: 90px;">Kendala & Rekomendasi</th>
                <th style="width: 45px; text-align: center;">Hadir</th>
                <th style="width: 65px;">Tanggal</th>
            </tr>
        </thead>
        <tbody>
            @forelse($laporanList ?? [] as $index => $lap)
                <tr>
                    <td style="text-align: center;">{{ $index + 1 }}</td>
                    <td>
                        <strong>{{ $lap->nama_kegiatan ?? ($lap->kegiatan?->nama_kegiatan ?? 'Kegiatan') }}</strong>
                    </td>
                    <td>{{ $lap->mentor?->name ?? 'Pengurus' }}</td>
                    <td>{{ $lap->ringkasan_pelaksanaan }}</td>
                    <td>
                        @if($lap->kendala)
                            <strong>Kendala:</strong> {{ $lap->kendala }}<br>
                        @endif
                        @if($lap->rekomendasi)
                            <strong>Saran:</strong> {{ $lap->rekomendasi }}
                        @endif
                        @if(!$lap->kendala && !$lap->rekomendasi)
                            <span style="color: #94a3b8;">-</span>
                        @endif
                    </td>
                    <td style="text-align: center;">{{ $lap->total_hadir ?? 0 }}</td>
                    <td>{{ $lap->created_at?->format('d/m/Y') ?? '-' }}</td>
                </tr>
            @empty
                <tr>
                    <td colspan="7" style="text-align: center; padding: 20px; color: #94a3b8;">
                        Belum ada laporan kegiatan yang tercatat.
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <!-- Tanda Tangan -->
    <table class="signatures">
        <tr>
            <td>
                Mengetahui,<br>
                <strong>Pembina / Mentor Kegiatan</strong>
                <br><br><br><br>
                ___________________________<br>
                NIP/NUPTK: -
            </td>
            <td style="text-align: right;">
                Disahkan Pada: {{ date('d F Y') }}<br>
                <strong>Ketua / BPH Organisasi FKTP</strong>
                <br><br><br><br>
                <strong>{{ $officerName ?? 'Ketua FKTP' }}</strong><br>
                Pengurus Inti
            </td>
        </tr>
    </table>

    <div class="footer-note">
        Dokumen resmi rekapitulasi laporan kegiatan Forum Kancah Teknologi Pembangunan Bandung (FKTP).
    </div>
</body>
</html>

