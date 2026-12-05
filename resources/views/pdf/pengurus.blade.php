<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Struktur Pengurus Organisasi - FKTP</title>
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
            text-transform: uppercase;
        }
        .badge-pengurus {
            background-color: #f3e8ff;
            color: #7e22ce;
            border: 1px solid #d8b4fe;
        }
        .badge-pasif {
            background-color: #f3f4f6;
            color: #4b5563;
            border: 1px solid #d1d5db;
        }
        .badge-lengser {
            background-color: #fef3c7;
            color: #b45309;
            border: 1px solid #fde68a;
        }
        .badge-aktif {
            background-color: #dcfce7;
            color: #166534;
            border: 1px solid #86efac;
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
                    <h2>Bagan Struktur Kepengurusan Organisasi</h2>
                    <p>Divisi: Media, Acara, Pendidikan, Humas, dan Inti (Ketua, BPH, OSIS) • Periode Aktif</p>
                </div>
            </td>
            <td style="width: 140px; text-align: right; font-size: 9px; color: #64748b;">
                <strong>FORMAT: STRUKTUR RESMI</strong><br>
                Tanggal: {{ date('d F Y') }}
            </td>
        </tr>
    </table>

    <!-- Info Metadata -->
    <div class="meta-box">
        <table class="meta-table">
            <tr>
                <td style="width: 18%;"><strong>Total Pengurus:</strong></td>
                <td style="width: 32%;">{{ count($pengurusList ?? []) }} Orang Terdata</td>
                <td style="width: 18%;"><strong>Tanggal Unduh:</strong></td>
                <td style="width: 32%;">{{ $generatedAt ?? date('d F Y, H:i') }} WIB</td>
            </tr>
            <tr>
                <td><strong>Filter Divisi:</strong></td>
                <td>{{ !empty($divisiFilter) ? ucfirst($divisiFilter) : 'Seluruh Divisi' }}</td>
                <td><strong>Petugas:</strong></td>
                <td>{{ $officerName ?? 'Administrator' }}</td>
            </tr>
        </table>
    </div>

    <!-- Tabel Data Pengurus -->
    <table class="data-table">
        <thead>
            <tr>
                <th style="width: 25px; text-align: center;">No</th>
                <th style="width: 70px;">Divisi</th>
                <th style="width: 90px;">Jabatan</th>
                <th>Nama Pengurus & Email</th>
                <th style="width: 65px;">Kelas</th>
                <th style="width: 80px;">No WhatsApp</th>
                <th style="width: 55px; text-align: center;">Status</th>
            </tr>
        </thead>
        <tbody>
            @forelse($pengurusList ?? [] as $index => $u)
                @php
                    $profile = $u->anggotaProfile;
                    $divisi = $profile?->divisi ?? 'Inti';
                    $jabatan = $profile?->jabatan ?? 'Pengurus';
                    $status = $profile?->status ?? 'Aktif';

                    $rawStatus = strtolower($status);
                    $statusBadgeClass = match(true) {
                        str_contains($rawStatus, 'pasif') => 'badge-pasif',
                        str_contains($rawStatus, 'lengser') => 'badge-lengser',
                        default => 'badge-aktif',
                    };
                @endphp
                <tr>
                    <td style="text-align: center;">{{ $index + 1 }}</td>
                    <td>
                        <span class="badge badge-pengurus">{{ ucfirst($divisi) }}</span>
                    </td>
                    <td><strong>{{ $jabatan }}</strong></td>
                    <td>
                        <strong>{{ $u->name }}</strong><br>
                        <span style="font-size: 8.5px; color: #64748b;">{{ $u->email }}</span>
                    </td>
                    <td>{{ $profile?->kelas ?? '-' }}</td>
                    <td>{{ $u->no_hp ?? '-' }}</td>
                    <td style="text-align: center;">
                        <span class="badge {{ $statusBadgeClass }}">{{ ucfirst($status) }}</span>
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="7" style="text-align: center; padding: 20px; color: #94a3b8;">
                        Tidak ada data pengurus yang ditemukan.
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
                <strong>Pembina Organisasi FKTP</strong>
                <br><br><br><br>
                ___________________________<br>
                NIP/NUPTK: -
            </td>
            <td style="text-align: right;">
                Disahkan Pada: {{ date('d F Y') }}<br>
                <strong>Ketua Umum FKTP</strong>
                <br><br><br><br>
                <strong>{{ $officerName ?? 'Ketua FKTP' }}</strong><br>
                Pengurus Inti
            </td>
        </tr>
    </table>

    <div class="footer-note">
        Dokumen resmi kepengurusan Forum Kancah Teknologi Pembangunan Bandung (FKTP) • Terverifikasi Sistem
    </div>
</body>
</html>

