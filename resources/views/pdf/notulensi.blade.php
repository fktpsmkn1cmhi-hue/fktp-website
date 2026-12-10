<!DOCTYPE html>
<html lang="id">
<head>
    <meta charset="UTF-8">
    <title>Notulensi Rapat - {{ $notulensi->judul }}</title>
    <style>
        body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #0A1128; line-height: 1.55; margin: 24px; }
        .header { border-bottom: 2px solid #1E3A8A; padding-bottom: 10px; margin-bottom: 16px; }
        .org { font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #047857; font-weight: bold; }
        h1 { font-size: 17px; margin: 4px 0 6px; color: #0A1128; }
        .meta { width: 100%; border-collapse: collapse; margin-bottom: 14px; }
        .meta td { padding: 4px 8px; border: 1px solid #DCE3F5; font-size: 10.5px; }
        .meta td.label { width: 24%; background: #F4F7FF; font-weight: bold; color: #1E3A8A; }
        .section-title { font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: #1E3A8A; border-bottom: 1px solid #DCE3F5; padding-bottom: 3px; margin: 14px 0 6px; font-weight: bold; }
        .box { background: #FAFBFD; border: 1px solid #DCE3F5; padding: 8px 10px; white-space: pre-line; }
        table.tasks { width: 100%; border-collapse: collapse; margin-top: 6px; }
        table.tasks th, table.tasks td { border: 1px solid #DCE3F5; padding: 5px 7px; text-align: left; font-size: 10px; }
        table.tasks th { background: #1E3A8A; color: #ffffff; }
        .footer { margin-top: 24px; font-size: 9.5px; color: #4A5578; text-align: right; }
    </style>
</head>
<body>
    <div class="header">
        <div class="org">Forum Kancah Teknologi Pembangunan (FKTP) — SMKN 1 Cimahi</div>
        <h1>{{ $notulensi->judul }}</h1>
    </div>

    <table class="meta">
        <tr>
            <td class="label">Jenis Rapat</td>
            <td>{{ $notulensi->tipe_rapat }}</td>
            <td class="label">Status</td>
            <td>{{ strtoupper($notulensi->status ?? 'TERBIT') }}</td>
        </tr>
        <tr>
            <td class="label">Tanggal &amp; Jam</td>
            <td>{{ $notulensi->tanggal_rapat?->translatedFormat('d F Y') ?? '-' }} {{ $notulensi->jam_rapat ? '• ' . $notulensi->jam_rapat : '' }}</td>
            <td class="label">Tempat</td>
            <td>{{ $notulensi->tempat ?: '-' }}</td>
        </tr>
        <tr>
            <td class="label">Notulis</td>
            <td colspan="3">{{ $notulensi->notulis?->name ?? '-' }}</td>
        </tr>
        <tr>
            <td class="label">Peserta Hadir</td>
            <td colspan="3">
                @if($notulensi->peserta->isNotEmpty())
                    {{ $notulensi->peserta->pluck('name')->implode(', ') }}
                @else
                    {{ $notulensi->peserta_hadir ?: '-' }}
                @endif
            </td>
        </tr>
    </table>

    <div class="section-title">Agenda Rapat</div>
    <div class="box">{{ $notulensi->agenda ?: '-' }}</div>

    @if($notulensi->pembahasan)
        <div class="section-title">Pembahasan</div>
        <div class="box">{{ $notulensi->pembahasan }}</div>
    @endif

    <div class="section-title">Keputusan Rapat</div>
    <div class="box">{{ $notulensi->hasil_keputusan ?: '-' }}</div>

    @if($notulensi->tindakLanjut->isNotEmpty())
        <div class="section-title">Tindak Lanjut</div>
        <table class="tasks">
            <thead>
                <tr>
                    <th style="width: 6%;">No</th>
                    <th>Uraian Tindak Lanjut</th>
                    <th style="width: 24%;">Penanggung Jawab</th>
                    <th style="width: 16%;">Tenggat</th>
                    <th style="width: 12%;">Status</th>
                </tr>
            </thead>
            <tbody>
                @foreach($notulensi->tindakLanjut as $i => $tl)
                    <tr>
                        <td>{{ $i + 1 }}</td>
                        <td>{{ $tl->uraian }}</td>
                        <td>{{ $tl->penanggungJawab?->name ?? $tl->penanggung_jawab_nama ?? '-' }}</td>
                        <td>{{ $tl->tenggat?->format('d/m/Y') ?? '-' }}</td>
                        <td>{{ ucfirst($tl->status) }}</td>
                    </tr>
                @endforeach
            </tbody>
        </table>
    @endif

    <div class="footer">
        Dicetak dari sistem internal FKTP SMKN 1 Cimahi pada {{ now()->format('d/m/Y H:i') }} WIB
    </div>
</body>
</html>
