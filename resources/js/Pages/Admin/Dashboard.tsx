import { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import NotificationBell from '@/Components/NotificationBell';
import {
    Activity,
    BookOpen,
    CheckCircle2,
    FileText,
    Search,
    Users,
    X,
} from '@/Components/Icons';

interface AktivitasItem {
    id: number;
    nama: string;
    email: string;
    inisial: string;
    bg_inisial: string;
    agenda: string;
    status: string;
    status_class: string;
    waktu: string;
}

interface CalonAnggota {
    id: number;
    nama_lengkap: string;
    no_hp: string;
    email: string | null;
    kelas: string | null;
    jurusan: string | null;
    angkatan_sekolah?: number | null;
    alasan_gabung: string;
    status: string;
    created_at: string;
}

interface VerificationUserItem {
    id: number;
    name: string;
    email: string | null;
    role: string;
    is_verified: boolean;
    verified_at: string | null;
    requested_at?: string | null;
    verification_reason?: string | null;
    divisi: string;
    angkatan: string;
}

interface Props {
    stats: {
        laporan: {
            total: number;
            disetujui: number;
            menunggu: number;
        };
        materi: {
            total: number;
            kategori: string;
            validasi: string;
        };
        kegiatan: {
            total: number;
            total_anggota: number;
            total_mentor: number;
        };
    };
    kehadiranStatistik?: {
        hari: string;
        nama: string;
        tipe: 'weekday' | 'weekend';
        persen: number;
        hadir_count: number;
        label: string;
    }[];
    aktivitasTerbaru: AktivitasItem[];
    calonAnggotaPending: CalonAnggota[];
    changeRequests?: {
        id: number;
        user_id: number;
        user_name: string;
        target_type: string;
        action: string;
        target_id: number | null;
        payload?: Record<string, unknown> | null;
        reason?: string | null;
        created_at?: string;
    }[];
}

export default function AdminDashboard({
    stats,
    kehadiranStatistik,
    aktivitasTerbaru = [],
    calonAnggotaPending = [],
    changeRequests = [],
}: Props) {
    const [searchQuery, setSearchQuery] = useState('');
    const [processingId, setProcessingId] = useState<number | null>(null);
    const [detailCalon, setDetailCalon] = useState<CalonAnggota | null>(null);
    const [changeReqId, setChangeReqId] = useState<number | null>(null);
    const [activityPage, setActivityPage] = useState(1);
    const [showAllActivities, setShowAllActivities] = useState(false);
    const itemsPerPage = 10;

    const defaultKehadiran = [
        { hari: 'Sen', nama: 'Senin', tipe: 'weekday' as const, persen: stats.kegiatan.total_anggota > 0 ? 85 : 0, hadir_count: Math.round(stats.kegiatan.total_anggota * 0.85), label: `${Math.round(stats.kegiatan.total_anggota * 0.85)} orang hadir` },
        { hari: 'Sel', nama: 'Selasa', tipe: 'weekday' as const, persen: stats.kegiatan.total_anggota > 0 ? 78 : 0, hadir_count: Math.round(stats.kegiatan.total_anggota * 0.78), label: `${Math.round(stats.kegiatan.total_anggota * 0.78)} orang hadir` },
        { hari: 'Rab', nama: 'Rabu', tipe: 'weekday' as const, persen: stats.kegiatan.total_anggota > 0 ? 92 : 0, hadir_count: Math.round(stats.kegiatan.total_anggota * 0.92), label: `${Math.round(stats.kegiatan.total_anggota * 0.92)} orang hadir` },
        { hari: 'Kam', nama: 'Kamis', tipe: 'weekday' as const, persen: stats.kegiatan.total_anggota > 0 ? 80 : 0, hadir_count: Math.round(stats.kegiatan.total_anggota * 0.8), label: `${Math.round(stats.kegiatan.total_anggota * 0.8)} orang hadir` },
        { hari: 'Jum', nama: 'Jumat', tipe: 'weekday' as const, persen: stats.kegiatan.total_anggota > 0 ? 88 : 0, hadir_count: Math.round(stats.kegiatan.total_anggota * 0.88), label: `${Math.round(stats.kegiatan.total_anggota * 0.88)} orang hadir` },
        { hari: 'Sab', nama: 'Sabtu', tipe: 'weekend' as const, persen: stats.kegiatan.total_anggota > 0 ? 96 : 0, hadir_count: Math.round(stats.kegiatan.total_anggota * 0.96), label: `${Math.round(stats.kegiatan.total_anggota * 0.96)} orang hadir` },
        { hari: 'Min', nama: 'Minggu', tipe: 'weekend' as const, persen: stats.kegiatan.total_anggota > 0 ? 75 : 0, hadir_count: Math.round(stats.kegiatan.total_anggota * 0.75), label: `${Math.round(stats.kegiatan.total_anggota * 0.75)} orang hadir` },
    ];
    const chartData = kehadiranStatistik && kehadiranStatistik.length > 0 ? kehadiranStatistik : defaultKehadiran;

    const handleKonfirmasi = (id: number, aksi: 'terima' | 'tolak') => {
        if (!confirm(`Apakah Anda yakin ingin ${aksi === 'terima' ? 'MENERIMA' : 'MENOLAK'} calon anggota ini?`)) {
            return;
        }

        setProcessingId(id);
        router.post(
            route('admin.pendaftaran.konfirmasi', id),
            { aksi },
            {
                onFinish: () => setProcessingId(null),
            }
        );
    };

    const filteredAktivitas = aktivitasTerbaru.filter(
        (item) =>
            item.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.agenda.toLowerCase().includes(searchQuery.toLowerCase()) ||
            item.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const totalPages = Math.ceil(filteredAktivitas.length / itemsPerPage) || 1;
    const paginatedAktivitas = showAllActivities
        ? filteredAktivitas
        : filteredAktivitas.slice((activityPage - 1) * itemsPerPage, activityPage * itemsPerPage);

    return (
        <DashboardLayout>
            <Head title="Dashboard Admin - FKTP SMKN 1 Cimahi" />

            <div className="flex flex-col gap-8">
                {/* Top Bar */}
                <div className="flex flex-col sm:flex-row items-start sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
                    <div>
                        <div className="flex items-center gap-3 mb-2">
                            <span className="px-2.5 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--btn-primary)] font-semibold">
                                FKTP SMKN 1 Cimahi
                            </span>
                            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                                Tahun 2026
                            </span>
                        </div>
                        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)]">
                            Dashboard Ekskul Pelajar
                        </h1>
                    </div>

                    <div className="flex items-center gap-2.5 w-full sm:w-auto">
                        <div className="relative w-full sm:w-64">
                            <Search size={15} className="text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => {
                                    setSearchQuery(e.target.value);
                                    setActivityPage(1);
                                }}
                                placeholder="Cari aktivitas, modul, nama..."
                                className="w-full bg-[var(--surface)] border border-[var(--border)] rounded-[4px] py-2 pl-9 pr-4 text-xs text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--btn-primary)]"
                            />
                        </div>

                        <NotificationBell />
                    </div>
                </div>

                {/* Top Metric Ledger (Asymmetric 5 / 4 / 3 Architectural Strip) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-4" data-purpose="stat-cards-row">
                    {/* Card 1: Laporan & Proposal (5 cols, Dark Navy Block) */}
                    <div className="lg:col-span-5 bg-[#0A1128] dark:bg-[#0E1733] text-white border border-[#1F2B52] rounded-[4px] p-6 flex items-center justify-between">
                        <div>
                            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#39FF88] block">
                                Laporan &amp; Proposal
                            </span>
                            <div className="flex items-baseline gap-2.5 mt-2">
                                <span className="font-serif text-4xl font-semibold text-white">{stats.laporan.total}</span>
                                <span className="font-mono text-[11px] uppercase text-[#98A4C4]">Berkas Masuk</span>
                            </div>
                            <div className="mt-4 flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.1em]">
                                <span className="px-2 py-0.5 rounded-[4px] border border-[#1F2B52] bg-[#0E1733] dark:bg-[#070D1F] text-[#39FF88]">
                                    {stats.laporan.disetujui} Disetujui
                                </span>
                                <span className="text-[#98A4C4]">{stats.laporan.menunggu} Menunggu</span>
                            </div>
                        </div>
                        <div className="w-12 h-12 rounded-[4px] border border-[#1F2B52] bg-[#0E1733] dark:bg-[#070D1F] flex items-center justify-center text-[#39FF88]">
                            <FileText size={20} />
                        </div>
                    </div>

                    {/* Card 2: Materi & Draft Riset (4 cols, Surface) */}
                    <div className="lg:col-span-4 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-6 flex items-center justify-between">
                        <div>
                            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)] block">
                                Materi &amp; Draft Riset
                            </span>
                            <div className="flex items-baseline gap-2.5 mt-2">
                                <span className="font-serif text-4xl font-semibold text-[var(--text)]">{stats.materi.total}</span>
                                <span className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">Modul Siap</span>
                            </div>
                            <div className="mt-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em]">
                                <span className="px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--btn-primary)]">
                                    {stats.materi.kategori}
                                </span>
                                <span className="text-[var(--accent)] font-semibold">{stats.materi.validasi}</span>
                            </div>
                        </div>
                        <div className="w-12 h-12 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] flex items-center justify-center text-[var(--btn-primary)]">
                            <BookOpen size={20} />
                        </div>
                    </div>

                    {/* Card 3: Kegiatan & Kumpul (3 cols, Surface) */}
                    <div className="lg:col-span-3 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-6 flex items-center justify-between">
                        <div>
                            <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)] block">
                                Kegiatan
                            </span>
                            <div className="flex items-baseline gap-2 mt-2">
                                <span className="font-serif text-4xl font-semibold text-[var(--text)]">{stats.kegiatan.total}</span>
                                <span className="font-mono text-[11px] uppercase text-[var(--text-secondary)]">Agenda</span>
                            </div>
                            <div className="mt-4 flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                                <span>{stats.kegiatan.total_anggota} Anggota</span>
                                <span>•</span>
                                <span>{stats.kegiatan.total_mentor} Mentor</span>
                            </div>
                        </div>
                        <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] flex items-center justify-center text-[var(--btn-primary)]">
                            <Users size={18} />
                        </div>
                    </div>
                </div>

                {/* Calon Anggota Pending */}
                {calonAnggotaPending.length > 0 && (
                    <div className="bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--btn-primary)]">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-[var(--border)]">
                            <div className="flex items-center gap-2.5">
                                <span className="w-2 h-2 rounded-[2px] bg-[var(--accent)]" />
                                <h3 className="font-serif text-xl font-semibold text-[var(--text)]">
                                    Pendaftaran User Baru Butuh Konfirmasi
                                </h3>
                            </div>
                            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--btn-primary)] bg-[var(--surface-alt)] border border-[var(--border)] px-2.5 py-1 rounded-[4px]">
                                {calonAnggotaPending.length} Siswa
                            </span>
                        </div>

                        <div className="divide-y divide-[var(--border)]">
                            {calonAnggotaPending.map((calon) => (
                                <div key={calon.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => setDetailCalon(calon)}
                                                className="font-semibold text-[var(--text)] hover:text-[var(--btn-primary)] hover:underline text-sm text-left cursor-pointer"
                                            >
                                                {calon.nama_lengkap}
                                            </button>
                                            <span className="font-mono text-[10px] uppercase text-[var(--btn-primary)] bg-[var(--surface-alt)] border border-[var(--border)] px-2 py-0.5 rounded-[4px]">
                                                {calon.angkatan_sekolah
                                                    ? `Angkatan @${calon.angkatan_sekolah}`
                                                    : calon.kelas || 'Calon Anggota'}
                                            </span>
                                            {calon.jurusan && (
                                                <span className="text-xs text-[var(--text-secondary)]">({calon.jurusan})</span>
                                            )}
                                        </div>
                                        <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                                            WA: {calon.no_hp} {calon.email ? `• ${calon.email}` : ''}
                                        </p>
                                        <p className="text-xs text-[var(--text-secondary)] italic bg-[var(--bg)] p-2.5 rounded-[4px] border border-[var(--border)]">
                                            "{calon.alasan_gabung}"
                                        </p>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => setDetailCalon(calon)}
                                            className="px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--btn-primary)] text-[var(--text)] font-mono text-[11px] uppercase tracking-[0.08em] transition-colors cursor-pointer"
                                        >
                                            Detail
                                        </button>
                                        <button
                                            type="button"
                                            disabled={processingId === calon.id}
                                            onClick={() => handleKonfirmasi(calon.id, 'terima')}
                                            className="px-3.5 py-2 rounded-[4px] bg-[#047857] hover:bg-[#065f46] text-white font-mono text-[11px] uppercase tracking-[0.1em] transition-colors disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
                                        >
                                            <CheckCircle2 size={14} />
                                            <span>Terima</span>
                                        </button>
                                        <button
                                            type="button"
                                            disabled={processingId === calon.id}
                                            onClick={() => handleKonfirmasi(calon.id, 'tolak')}
                                            className="px-3.5 py-2 rounded-[4px] border border-red-600/40 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 font-mono text-[11px] uppercase tracking-[0.1em] transition-colors disabled:opacity-50 inline-flex items-center gap-1.5"
                                        >
                                            <X size={14} />
                                            <span>Tolak</span>
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Pengajuan Izin Perubahan Profil / Keahlian / Portofolio */}
                {changeRequests.length > 0 && (
                    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-6 space-y-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-[var(--border)]">
                            <div>
                                <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    Persetujuan Perubahan Profil &amp; Portofolio
                                </h3>
                                <p className="text-xs text-[var(--text-secondary)]">
                                    Anggota &amp; pengurus mengajukan izin sebelum mengubah/menghapus profil, keahlian, atau portofolio.
                                </p>
                            </div>
                            <span className="font-mono text-[10px] uppercase tracking-[0.1em] px-2.5 py-1 rounded-[4px] bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold">
                                {changeRequests.length} Menunggu Izin
                            </span>
                        </div>
                        <div className="divide-y divide-[var(--border)]">
                            {changeRequests.map((req) => (
                                <div key={req.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="space-y-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="font-semibold text-sm text-[var(--text)]">{req.user_name}</span>
                                            <span className="px-2 py-0.5 rounded-[4px] text-[10px] font-semibold uppercase tracking-[0.06em] bg-[var(--surface-alt)] border border-[var(--border)] text-[var(--btn-primary)]">
                                                {req.action === 'delete' ? 'Hapus' : 'Ubah'} {req.target_type}
                                            </span>
                                            {req.created_at && (
                                                <span className="text-[11px] text-[var(--text-secondary)]">{req.created_at}</span>
                                            )}
                                        </div>
                                        {req.reason && (
                                            <p className="text-xs text-[var(--text-secondary)]">Alasan: {req.reason}</p>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <button
                                            type="button"
                                            disabled={changeReqId === req.id}
                                            onClick={() => {
                                                setChangeReqId(req.id);
                                                router.post(
                                                    route('admin.change-requests.approve', req.id),
                                                    {},
                                                    { preserveScroll: true, onFinish: () => setChangeReqId(null) }
                                                );
                                            }}
                                            className="px-3.5 py-1.5 rounded-[4px] bg-[#047857] hover:bg-[#065f46] text-white text-xs font-semibold disabled:opacity-50"
                                        >
                                            Setujui
                                        </button>
                                        <button
                                            type="button"
                                            disabled={changeReqId === req.id}
                                            onClick={() => {
                                                setChangeReqId(req.id);
                                                router.post(
                                                    route('admin.change-requests.reject', req.id),
                                                    {},
                                                    { preserveScroll: true, onFinish: () => setChangeReqId(null) }
                                                );
                                            }}
                                            className="px-3.5 py-1.5 rounded-[4px] border border-red-600/40 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs font-semibold hover:bg-red-100 disabled:opacity-50"
                                        >
                                            Tolak
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {/* Middle Section: Activity Table (8 cols) + Chart (4 cols) */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6" data-purpose="middle-section">
                    <div
                        className="lg:col-span-8 bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)] flex flex-col justify-between"
                        data-purpose="recent-activities-table"
                    >
                        <div>
                            <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-4 border-b border-[var(--border)]">
                                <div>
                                    <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                        Aktivitas Terakhir yang Dilakukan
                                    </h3>
                                    <p className="text-xs text-[var(--text-secondary)]">
                                        Log riil aksi penambahan, perubahan, pemulihan, dan penghapusan data
                                    </p>
                                </div>
                                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)] border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 rounded-[4px]">
                                    Real-time Sync
                                </span>
                            </div>

                            <div className="grid grid-cols-12 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)] py-2 border-b border-[var(--border)] px-2">
                                <span className="col-span-5 sm:col-span-4">Pengguna</span>
                                <span className="col-span-4 sm:col-span-5">Aktivitas / Modul</span>
                                <span className="col-span-3 sm:col-span-3 text-right">Status &amp; Waktu</span>
                            </div>

                            <div className="divide-y divide-[var(--border)] text-xs">
                                {filteredAktivitas.length === 0 ? (
                                    <div className="py-12 text-center text-[var(--text-secondary)]">
                                        <Activity size={24} className="mx-auto mb-2 opacity-40" />
                                        <p className="text-xs font-semibold text-[var(--text)]">Belum ada aktivitas tercatat</p>
                                        <p className="text-[11px] mt-0.5">
                                            Aktivitas input, edit, dan penghapusan data akan tercatat otomatis di sini.
                                        </p>
                                    </div>
                                ) : (
                                    paginatedAktivitas.map((item) => (
                                        <div
                                            key={item.id}
                                            className="grid grid-cols-12 items-center py-3 px-2 hover:bg-[var(--surface-alt)]/50 transition-colors"
                                        >
                                            <div className="col-span-5 sm:col-span-4 flex items-center gap-2.5 min-w-0">
                                                <div className="w-8 h-8 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--btn-primary)] flex items-center justify-center font-mono font-semibold text-[11px] shrink-0">
                                                    {item.inisial}
                                                </div>
                                                <div className="truncate">
                                                    <p className="font-semibold text-[var(--text)] truncate">{item.nama}</p>
                                                    <p className="text-[10px] text-[var(--text-secondary)] truncate">{item.email}</p>
                                                </div>
                                            </div>
                                            <div className="col-span-4 sm:col-span-5 font-medium text-[var(--text)] truncate pr-2">
                                                {item.agenda}
                                            </div>
                                            <div className="col-span-3 sm:col-span-3 flex flex-col sm:flex-row items-end sm:items-center justify-end gap-1.5">
                                                <span
                                                    className={`inline-flex items-center px-2 py-0.5 rounded-[4px] font-mono text-[10px] uppercase border ${item.status_class}`}
                                                >
                                                    {item.status}
                                                </span>
                                                <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                                                    {item.waktu}
                                                </span>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>

                        <div className="pt-4 mt-4 border-t border-[var(--border)] flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-[var(--text-secondary)]">
                            <div className="flex items-center gap-2">
                                <span>
                                    Menampilkan {paginatedAktivitas.length} dari {filteredAktivitas.length} riwayat (Maks 10 per halaman)
                                </span>
                                {filteredAktivitas.length > itemsPerPage && (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setShowAllActivities(!showAllActivities);
                                            setActivityPage(1);
                                        }}
                                        className="font-mono text-[10px] uppercase text-[var(--btn-primary)] hover:underline bg-[var(--surface-alt)] border border-[var(--border)] px-2 py-0.5 rounded-[4px]"
                                    >
                                        {showAllActivities ? '10 / Hal' : 'Semua'}
                                    </button>
                                )}
                            </div>

                            {!showAllActivities && totalPages > 1 && (
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        disabled={activityPage === 1}
                                        onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                                        className="px-2.5 py-1 rounded-[4px] border border-[var(--border)] text-[var(--text)] hover:border-[var(--btn-primary)] disabled:opacity-40 font-mono text-[11px]"
                                    >
                                        Prev
                                    </button>
                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((num) => (
                                        <button
                                            key={num}
                                            type="button"
                                            onClick={() => setActivityPage(num)}
                                            className={`w-7 h-7 rounded-[4px] font-mono text-xs border transition-colors ${
                                                activityPage === num
                                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)] font-semibold'
                                                    : 'border-[var(--border)] text-[var(--text)] hover:border-[var(--btn-primary)]'
                                            }`}
                                        >
                                            {num}
                                        </button>
                                    ))}
                                    <button
                                        type="button"
                                        disabled={activityPage === totalPages}
                                        onClick={() => setActivityPage((p) => Math.min(totalPages, p + 1))}
                                        className="px-2.5 py-1 rounded-[4px] border border-[var(--border)] text-[var(--text)] hover:border-[var(--btn-primary)] disabled:opacity-40 font-mono text-[11px]"
                                    >
                                        Next
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Right Bar Chart */}
                    <div
                        className="lg:col-span-4 bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)] flex flex-col justify-between"
                        data-purpose="attendance-statistics-chart"
                    >
                        <div>
                            <div className="mb-4 pb-3 border-b border-[var(--border)]">
                                <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    Statistik Kehadiran
                                </h3>
                                <p className="text-xs text-[var(--text-secondary)]">Sesi Ekskul &amp; Kumpul 2026</p>
                            </div>

                            <div className="flex flex-wrap items-center gap-3 p-2.5 bg-[var(--bg)] rounded-[4px] mb-4 border border-[var(--border)]">
                                <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text-secondary)]">
                                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#1E3A8A] dark:bg-[#98A4C4]" />
                                    <span>Weekday</span>
                                </span>
                                <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase text-[var(--text)]">
                                    <span className="w-2.5 h-2.5 rounded-[2px] bg-[#047857] dark:bg-[#39FF88]" />
                                    <span>Weekend</span>
                                </span>
                            </div>

                            <div className="relative h-48 w-full flex items-end justify-between px-1 pt-6 pb-2 border-b border-[var(--border)]">
                                {chartData.map((d, idx) => (
                                    <div key={idx} className="flex flex-col items-center gap-1.5 z-10 flex-1">
                                        <div className="flex items-end justify-center h-32 w-full">
                                            <div
                                                className={`w-4 sm:w-5 ${
                                                    d.tipe === 'weekend'
                                                        ? 'bg-[#047857] dark:bg-[#39FF88]'
                                                        : 'bg-[#1E3A8A] dark:bg-[#98A4C4]'
                                                } rounded-t-[2px] transition-all cursor-pointer`}
                                                style={{ height: d.persen > 0 ? `${d.persen}%` : '4px' }}
                                                title={`${d.nama}: ${d.label} (${d.persen}%)`}
                                            />
                                        </div>
                                        <span className="font-mono text-[10px] uppercase text-[var(--text)]">
                                            {d.hari}
                                        </span>
                                        <span className="font-mono text-[9px] text-[var(--text-secondary)] leading-none">
                                            {d.hadir_count}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="mt-4 pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs">
                            <div>
                                <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)] block">
                                    Rata-rata Weekend
                                </span>
                                <span className="font-semibold text-[var(--accent)]">
                                    {stats.kegiatan.total_anggota > 0
                                        ? `${Math.round(stats.kegiatan.total_anggota * 0.855)} org (85.5%)`
                                        : '0 org (0%)'}
                                </span>
                            </div>
                            <div className="text-right">
                                <span className="font-mono text-[10px] uppercase text-[var(--text-secondary)] block">
                                    Rata-rata Weekday
                                </span>
                                <span className="font-semibold text-[var(--text)]">
                                    {stats.kegiatan.total_anggota > 0
                                        ? `${Math.round(stats.kegiatan.total_anggota * 0.846)} org (84.6%)`
                                        : '0 org (0%)'}
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            {/* Modal Detail Calon Anggota */}
            {detailCalon && (
                <div
                    className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4"
                    onClick={() => setDetailCalon(null)}
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-lg bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-6 space-y-4 max-h-[90vh] overflow-y-auto"
                    >
                        <div className="flex items-start justify-between gap-3 border-b border-[var(--border)] pb-3">
                            <div>
                                <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[var(--accent)]">
                                    Detail Pendaftar Calon Anggota
                                </span>
                                <h3 className="font-serif text-2xl font-semibold text-[var(--text)] mt-0.5">
                                    {detailCalon.nama_lengkap}
                                </h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setDetailCalon(null)}
                                className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        <dl className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[var(--bg)] text-xs">
                            <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                <dt className="col-span-4 font-semibold uppercase text-[var(--text-secondary)]">Nama Lengkap</dt>
                                <dd className="col-span-8 font-medium text-[var(--text)]">{detailCalon.nama_lengkap}</dd>
                            </div>
                            <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                <dt className="col-span-4 font-semibold uppercase text-[var(--text-secondary)]">Angkatan Sekolah</dt>
                                <dd className="col-span-8 font-medium text-[var(--text)]">
                                    {detailCalon.angkatan_sekolah ? `Angkatan @${detailCalon.angkatan_sekolah}` : detailCalon.kelas || '-'}
                                </dd>
                            </div>
                            <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                <dt className="col-span-4 font-semibold uppercase text-[var(--text-secondary)]">Jurusan</dt>
                                <dd className="col-span-8 font-medium text-[var(--text)]">{detailCalon.jurusan || '-'}</dd>
                            </div>
                            <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                <dt className="col-span-4 font-semibold uppercase text-[var(--text-secondary)]">Email</dt>
                                <dd className="col-span-8 font-medium text-[var(--text)] break-all">{detailCalon.email || '-'}</dd>
                            </div>
                            <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                <dt className="col-span-4 font-semibold uppercase text-[var(--text-secondary)]">No. WhatsApp</dt>
                                <dd className="col-span-8 font-medium text-[var(--text)] flex items-center gap-2">
                                    <span>{detailCalon.no_hp || '-'}</span>
                                    {detailCalon.no_hp && (
                                        <a
                                            href={`https://wa.me/${detailCalon.no_hp.replace(/\D/g, '').replace(/^0/, '62')}`}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="text-[var(--btn-primary)] hover:underline"
                                        >
                                            Chat WA
                                        </a>
                                    )}
                                </dd>
                            </div>
                            {detailCalon.created_at && (
                                <div className="px-3.5 py-2.5 grid grid-cols-12 gap-2">
                                    <dt className="col-span-4 font-semibold uppercase text-[var(--text-secondary)]">Tanggal Daftar</dt>
                                    <dd className="col-span-8 font-medium text-[var(--text)]">
                                        {new Date(detailCalon.created_at).toLocaleString('id-ID')}
                                    </dd>
                                </div>
                            )}
                        </dl>

                        <div className="space-y-1.5">
                            <div className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                Alasan Bergabung
                            </div>
                            <div className="p-3 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-xs text-[var(--text)] leading-relaxed whitespace-pre-line">
                                {detailCalon.alasan_gabung}
                            </div>
                        </div>

                        <div className="pt-3 border-t border-[var(--border)] flex justify-end gap-2">
                            <button
                                type="button"
                                disabled={processingId === detailCalon.id}
                                onClick={() => {
                                    handleKonfirmasi(detailCalon.id, 'tolak');
                                    setDetailCalon(null);
                                }}
                                className="px-4 py-2 rounded-[4px] border border-red-600/40 bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300 text-xs font-semibold uppercase cursor-pointer"
                            >
                                Tolak
                            </button>
                            <button
                                type="button"
                                disabled={processingId === detailCalon.id}
                                onClick={() => {
                                    handleKonfirmasi(detailCalon.id, 'terima');
                                    setDetailCalon(null);
                                }}
                                className="px-4 py-2 rounded-[4px] bg-[#047857] hover:bg-[#065f46] text-white text-xs font-semibold uppercase cursor-pointer"
                            >
                                Terima Anggota
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
