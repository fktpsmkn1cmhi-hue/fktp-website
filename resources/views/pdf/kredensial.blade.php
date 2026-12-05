<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Daftar Akun Anggota & Pengurus - FKTP</title>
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
            background-color: #ffffff;
            color: #1e293b;
            font-size: 10px;
            line-height: 1.4;
        }
        .header-table {
            width: 100%;
            border-bottom: 3px double #0054d6;
            padding-bottom: 10px;
            margin-bottom: 12px;
        }
        .header-table td {
            vertical-align: middle;
        }
        .header-title {
            font-size: 15px;
            font-weight: bold;
            color: #0054d6;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 2px;
        }
        .header-subtitle {
            font-size: 11px;
            font-weight: bold;
            color: #0f172a;
            margin-bottom: 3px;
        }
        .header-meta {
            font-size: 8.5px;
            color: #64748b;
        }
        .meta-box {
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            border-radius: 6px;
            padding: 8px 12px;
            margin-bottom: 14px;
        }
        .meta-table {
            width: 100%;
            font-size: 9.5px;
        }
        .meta-table td {
            padding: 2px 4px;
        }
        .data-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 9px;
            margin-bottom: 18px;
        }
        .data-table th {
            background-color: #0054d6;
            color: #ffffff;
            padding: 6px 8px;
            text-align: left;
            font-size: 9px;
            text-transform: uppercase;
            letter-spacing: 0.3px;
            border: 1px solid #0043aa;
        }
        .data-table td {
            padding: 6px 8px;
            border: 1px solid #e2e8f0;
            vertical-align: middle;
        }
        .data-table tr:nth-child(even) td {
            background-color: #f8fafc;
        }
        .code-box {
            font-family: 'Courier New', Courier, monospace;
            font-weight: bold;
            background-color: #e2e8f0;
            padding: 2px 4px;
            border-radius: 3px;
            color: #0f172a;
        }
        .badge {
            display: inline-block;
            padding: 2px 6px;
            border-radius: 4px;
            font-size: 8px;
            font-weight: bold;
            text-transform: uppercase;
        }
        .badge-mentor {
            background-color: #fee2e2;
            color: #dc2626;
            border: 1px solid #fca5a5;
        }
        .badge-pengurus {
            background-color: #e0e7ff;
            color: #3730a3;
            background-color: #f3e8ff;
            color: #7e22ce;
            border: 1px solid #d8b4fe;
        }
        .badge-anggota {
            background-color: #dcfce7;
            color: #166534;
            border: 1px solid #86efac;
        }
        .badge-calon {
            background-color: #e0f2fe;
            color: #0369a1;
            border: 1px solid #bae6fd;
        }
        .badge-pasif {
            background-color: #f3f4f6;
            color: #4b5563;
            border: 1px solid #d1d5db;
        }
        .badge-lengser {
            background-color: #fef3c7;
            color: #92400e;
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
            margin-top: 20px;
            page-break-inside: avoid;
        }
        .signatures td {
            width: 50%;
            vertical-align: top;
            font-size: 9.5px;
        }
        .signature-line {
            display: inline-block;
            width: 180px;
            border-bottom: 1px solid #0f172a;
            margin-top: 50px;
            margin-bottom: 4px;
        }
        .footer-note {
            margin-top: 15px;
            padding: 8px;
            background: #f8fafc;
            border: 1px dashed #cbd5e1;
            border-radius: 5px;
            font-size: 8px;
            color: #475569;
            page-break-inside: avoid;
        }
    </style>
</head>
<body>

    <!-- Kop Surat FKTP -->
    <table class="header-table">
        <tr>
            <td style="width: 70px;">
                <div style="width: 55px; height: 55px; background: #0054d6; border-radius: 50%; text-align: center; line-height: 55px; color: #fff; font-size: 20px; font-weight: bold;">
                    FK
                </div>
            </td>
            <td>
                <div class="header-title">FORUM KANCAH TEKNOLOGI PEMBANGUNAN BANDUNG (FKTP)</div>
                <div class="header-subtitle">DOKUMEN KREDENSIAL AKSES AKUN RESMI ORGANISASI</div>
                <div class="header-meta">Sekretariat: Jl. Mahar Martanegara No. 48, Utama, Cimahi Selatan, Kota Cimahi 40533 • Email: fktpsmkn1cmhi@gmail.com • WA: +62 838-7650-9110</div>
            </td>
        </tr>
    </table>

    <!-- Info Metadata Dokumen -->
    <div class="meta-box">
        <table class="meta-table">
            <tr>
                <td style="width: 18%;"><strong>Kategori Akun:</strong></td>
                <td style="width: 32%;">{{ strtoupper($scope ?? 'Semua') }}</td>
                <td style="width: 18%;"><strong>Tanggal Unduh:</strong></td>
                <td style="width: 32%;">{{ $generatedAt ?? date('d F Y, H:i') }}</td>
            </tr>
            <tr>
                <td><strong>Filter Divisi:</strong></td>
                <td>{{ !empty($divisi) && $divisi !== 'semua' ? ucfirst($divisi) : 'Semua Divisi' }}</td>
                <td><strong>Petugas Pengunduh:</strong></td>
                <td>{{ $officerName ?? 'Administrator' }} ({{ $officerJabatan ?? 'Pengurus' }})</td>
            </tr>
            <tr>
                <td><strong>Total Akun:</strong></td>
                <td colspan="3">{{ count($accountsList ?? ($pendaftarList ?? [])) }} Akun Terdata</td>
            </tr>
        </table>
    </div>

    <!-- Tabel Data Kredensial -->
    <table class="data-table">
        <thead>
            <tr>
                <th style="width: 25px; text-align: center;">No</th>
                <th style="width: 70px;">Tipe</th>
                <th>Nama Lengkap</th>
                <th style="width: 75px;">Kelas / Jur.</th>
                <th style="width: 85px;">Username</th>
                <th style="width: 85px;">Password Awal</th>
                <th style="width: 85px;">No WhatsApp</th>
                <th style="width: 55px; text-align: center;">Status</th>
            </tr>
        </thead>
        <tbody>
            @php
                $items = $accountsList ?? ($pendaftarList ?? []);
            @endphp
            @forelse($items as $index => $item)
                @php
                    $isArr = is_array($item);
                    $tipe = $isArr ? ($item['tipe'] ?? 'anggota') : ($item->tipe ?? 'anggota');
                    $tipeLabel = $isArr ? ($item['tipe_label'] ?? ucfirst($tipe)) : 'Anggota';
                    $nama = $isArr ? $item['nama_lengkap'] : $item->nama_lengkap;
                    $email = $isArr ? ($item['email'] ?? '') : ($item->email ?? '');
                    $kelas = $isArr ? ($item['kelas'] ?? '-') : ($item->kelas ?? '-');
                    $username = $isArr ? ($item['username'] ?? '-') : ($item->username ?? ($item->username_otomatis ?? '-'));
                    $password = $isArr ? ($item['initial_password'] ?? '-') : ($item->initial_password ?? ($item->password_otomatis ?? '-'));
                    $noHp = $isArr ? ($item['no_hp'] ?? '-') : ($item->no_hp ?? '-');
                    $status = $isArr ? ($item['status'] ?? 'Aktif') : (is_object($item->status ?? null) ? $item->status->value : ($item->status ?? 'Aktif'));

                    $badgeClass = match($tipe) {
                        'mentor' => 'badge-mentor',
                        'pengurus' => 'badge-pengurus',
                        'pendaftaran' => 'badge-calon',
                        default => 'badge-anggota',
                    };

                    $rawStatus = strtolower($status);
                    $statusBadgeClass = match(true) {
                        str_contains($rawStatus, 'pasif') => 'badge-pasif',
                        str_contains($rawStatus, 'lengser') => 'badge-lengser',
                        str_contains($rawStatus, 'tolak') => 'badge-mentor',
                        str_contains($rawStatus, 'menunggu') => 'badge-calon',
                        default => 'badge-aktif',
                    };
                @endphp
                <tr>
                    <td style="text-align: center;">{{ $index + 1 }}</td>
                    <td>
                        <span class="badge {{ $badgeClass }}">{{ $tipeLabel }}</span>
                    </td>
                    <td>
                        <strong>{{ $nama }}</strong>
                        @if(!empty($email))
                            <br><span style="font-size: 8px; color: #64748b;">{{ $email }}</span>
                        @endif
                    </td>
                    <td>{{ $kelas }}</td>
                    <td>
                        @if($username !== 'Belum Ada Akun' && $username !== '-')
                            <span class="code-box">{{ $username }}</span>
                        @else
                            <span style="color: #64748b; font-style: italic; font-size: 8px;">Belum dibuat</span>
                        @endif
                    </td>
                    <td>
                        @if($password !== 'Menunggu Persetujuan' && $password !== '-')
                            <span class="code-box">{{ $password }}</span>
                        @else
                            <span style="color: #64748b; font-style: italic; font-size: 8px;">Menunggu Persetujuan</span>
                        @endif
                    </td>
                    <td>{{ $noHp }}</td>
                    <td style="text-align: center;">
                        <span class="badge {{ $statusBadgeClass }}">{{ ucfirst($status) }}</span>
                    </td>
                </tr>
            @empty
                <tr>
                    <td colspan="8" style="text-align: center; padding: 20px; color: #64748b;">
                        Tidak ada data akun yang sesuai dengan kriteria filter saat ini.
                    </td>
                </tr>
            @endforelse
        </tbody>
    </table>

    <!-- Tanda Tangan -->
    <table class="signatures">
        <tr>
            <td style="text-align: center;">
                Mengetahui,<br>
                <strong>Ketua Umum FKTP</strong>
                <div class="signature-line"></div>
                <strong>Zafira Admin</strong><br>
                <span>NIP/NIS. 2024.FKTP.001</span>
            </td>
            <td style="text-align: center;">
                Dikeluarkan pada {{ date('d F Y') }}<br>
                <strong>Petugas Administrasi Kredensial</strong>
                <div class="signature-line"></div>
                <strong>{{ $officerName ?? 'Pengurus Organisasi' }}</strong><br>
                <span>{{ $officerJabatan ?? 'Administrator Sistem' }}</span>
            </td>
        </tr>
    </table>

    <div class="footer-note">
        <strong>PENTING & RAHASIA:</strong> Dokumen ini berisi informasi kredensial login (username & password) untuk akses akun internal FKTP SMKN 1 Cimahi. Harap jaga kerahasiaan lembar ini dan bagikan hanya kepada anggota/pengurus yang bersangkutan. Pengguna dianjurkan segera mengubah password setelah login pertama.
    </div>

</body>
</html>
