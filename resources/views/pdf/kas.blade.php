<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Laporan Kas - {{ $mingguLabel }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 10.5px; color: #0A1128; margin: 22px; }
        .header { border-bottom: 2px solid #1E3A8A; padding-bottom: 8px; margin-bottom: 14px; }
        .org { font-size: 9.5px; text-transform: uppercase; letter-spacing: 1px; color: #047857; font-weight: bold; }
        h1 { font-size: 16px; margin: 4px 0 2px; }
        .summary { margin-bottom: 12px; font-size: 10.5px; }
        .holiday-box { background: #F1F5F9; border: 1px solid #CBD5E1; padding: 8px 10px; margin-bottom: 12px; font-size: 10.5px; color: #334155; }
        table { width: 100%; border-collapse: collapse; }
        th, td { border: 1px solid #DCE3F5; padding: 5px 6px; text-align: left; }
        th { background: #1E3A8A; color: #ffffff; font-size: 9.5px; }
        .num { text-align: right; }
        .lunas { color: #047857; font-weight: bold; }
        .lunas_kurang { color: #4D7C0F; font-weight: bold; }
        .sebagian { color: #B45309; font-weight: bold; }
        .belum { color: #B91C1C; font-weight: bold; }
        .libur { color: #64748B; font-weight: bold; }
        .footer { margin-top: 18px; font-size: 9px; color: #4A5578; text-align: right; }
    </style>
</head>
<body>
    <div class="header">
        <div class="org">Forum Kancah Teknologi Pembangunan (FKTP) — SMKN 1 Cimahi</div>
        <h1>Laporan Kas Anggota: {{ $mingguLabel }}</h1>
    </div>

    @if($liburAlasan)
        <div class="holiday-box">
            <strong>STATUS: LIBUR</strong> — {{ $liburAlasan }}. Minggu ini tidak ditagih dan tidak dihitung sebagai tunggakan.
        </div>
    @else
        <div class="summary">
            <strong>Total Terkumpul:</strong> Rp {{ number_format($totalTerkumpul, 0, ',', '.') }} &nbsp;|&nbsp;
            <strong>Belum Terkumpul:</strong> Rp {{ number_format($totalTunggakan, 0, ',', '.') }} &nbsp;|&nbsp;
            <strong>Kekurangan Terbawa:</strong> Rp {{ number_format($totalKekuranganTerbawa, 0, ',', '.') }}
        </div>
    @endif

    <table>
        <thead>
            <tr>
                <th style="width: 4%;">No</th>
                <th>Nama Anggota</th>
                <th style="width: 15%;">Angkatan</th>
                <th style="width: 12%;">Kelas</th>
                <th class="num" style="width: 12%;">Kekurangan Terbawa</th>
                <th class="num" style="width: 12%;">Total Tagihan</th>
                <th class="num" style="width: 12%;">Dibayar</th>
                <th style="width: 15%;">Status</th>
            </tr>
        </thead>
        <tbody>
            @foreach($rows as $i => $row)
                <tr>
                    <td>{{ $i + 1 }}</td>
                    <td>{{ $row['name'] }}</td>
                    <td>{{ $row['angkatan'] }}</td>
                    <td>{{ $row['kelas'] }}</td>
                    <td class="num">Rp {{ number_format($row['kekurangan_terbawa'], 0, ',', '.') }}</td>
                    <td class="num">Rp {{ number_format($row['tagihan'], 0, ',', '.') }}</td>
                    <td class="num">Rp {{ number_format($row['bayar'], 0, ',', '.') }}</td>
                    <td class="{{ $row['status'] }}">{{ $row['status_label'] }}</td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <div class="footer">
        Dicetak oleh {{ $dicetakOleh }} pada {{ now()->format('d/m/Y H:i') }} WIB
    </div>
</body>
</html>
