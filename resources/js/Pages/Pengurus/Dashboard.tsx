import { Head, Link } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Kegiatan } from '@/types';
import {
    ArrowRight,
    Calendar,
    ChevronRight,
    ImageIcon,
    MapPin,
    UserCheck,
    UserPlus,
    Users,
} from '@/Components/Icons';

interface CalonAnggota {
    id: number;
    nama_lengkap: string;
    no_hp: string;
    email: string | null;
    kelas: string;
    jurusan: string | null;
    alasan_gabung: string;
    status: string;
    created_at: string;
}

interface DokumentasiItem {
    id: number;
    judul: string;
    file_path: string;
    tipe: string;
    caption: string | null;
    kegiatan?: Kegiatan;
}

interface Props {
    stats: {
        total_anggota: number;
        kegiatan_bulan_ini: number;
        pendaftaran_pending: number;
        total_dokumentasi: number;
    };
    kegiatanTerdekat: Kegiatan[];
    calonAnggotaTerbaru: CalonAnggota[];
    dokumentasiTerbaru: DokumentasiItem[];
}

export default function PengurusDashboard({
    stats,
    kegiatanTerdekat,
    calonAnggotaTerbaru,
    dokumentasiTerbaru,
}: Props) {
    return (
        <DashboardLayout
            title="Dashboard Pengurus Ekskul"
            description="Pusat koordinasi kegiatan, pendataan anggota, dan dokumentasi FKTP Bandung"
        >
            <Head title="Dashboard Pengurus - FKTP Bandung" />

            {/* Metric Ledger */}
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
                <div className="p-5 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--btn-primary)] flex items-center justify-center shrink-0">
                        <Users size={18} />
                    </div>
                    <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                            Anggota Terdaftar
                        </p>
                        <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                            {stats.total_anggota} <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">Siswa</span>
                        </h3>
                    </div>
                </div>

                <div className="p-5 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--btn-primary)] flex items-center justify-center shrink-0">
                        <Calendar size={18} />
                    </div>
                    <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                            Kegiatan Bulan Ini
                        </p>
                        <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                            {stats.kegiatan_bulan_ini} <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">Agenda</span>
                        </h3>
                    </div>
                </div>

                <div className="p-5 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)] flex items-center justify-center shrink-0">
                        <UserPlus size={18} />
                    </div>
                    <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                            Pendaftar Baru
                        </p>
                        <h3 className="font-serif text-2xl font-semibold text-[var(--accent)]">
                            {stats.pendaftaran_pending} <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">Menunggu</span>
                        </h3>
                    </div>
                </div>

                <div className="p-5 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--btn-primary)] flex items-center justify-center shrink-0">
                        <ImageIcon size={18} />
                    </div>
                    <div>
                        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                            Arsip Dokumentasi
                        </p>
                        <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                            {stats.total_dokumentasi} <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">File</span>
                        </h3>
                    </div>
                </div>
            </div>

            {/* Content Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 space-y-6">
                    <div className="bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)]">
                        <div className="flex items-center justify-between mb-5 pb-4 border-b border-[var(--border)]">
                            <div>
                                <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    Agenda Kegiatan Terdekat
                                </h2>
                                <p className="text-xs text-[var(--text-secondary)]">
                                    Daftar agenda kegiatan yang akan segera diselenggarakan
                                </p>
                            </div>
                            <Link
                                href="/kegiatan"
                                className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--btn-primary)] hover:underline inline-flex items-center gap-1"
                            >
                                <span>Lihat Semua</span>
                                <ArrowRight size={13} />
                            </Link>
                        </div>

                        <div className="space-y-3">
                            {kegiatanTerdekat.map((item) => (
                                <div
                                    key={item.id}
                                    className="p-4 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                                >
                                    <div className="space-y-1.5">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="px-2 py-0.5 rounded-[4px] font-mono text-[10px] uppercase border border-[var(--border)] bg-[var(--surface)] text-[var(--btn-primary)]">
                                                {item.kategori?.nama}
                                            </span>
                                            <h4 className="font-serif text-xl font-semibold text-[var(--text)]">
                                                {item.nama_kegiatan}
                                            </h4>
                                        </div>
                                        <p className="font-mono text-[11px] text-[var(--text-secondary)] flex flex-wrap items-center gap-4">
                                            <span className="inline-flex items-center gap-1.5">
                                                <Calendar size={13} className="text-[var(--btn-primary)]" />
                                                {item.tanggal_mulai ? new Date(item.tanggal_mulai).toLocaleDateString('id-ID') : ''}
                                            </span>
                                            <span className="inline-flex items-center gap-1.5">
                                                <MapPin size={13} className="text-[var(--btn-primary)]" />
                                                {item.lokasi}
                                            </span>
                                            {item.mentor && (
                                                <span className="inline-flex items-center gap-1.5">
                                                    <UserCheck size={13} className="text-[var(--accent)]" />
                                                    {item.mentor.name}
                                                </span>
                                            )}
                                        </p>
                                    </div>
                                    <Link
                                        href="/kegiatan"
                                        className="editorial-btn-secondary px-3 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-1 shrink-0 self-start sm:self-center"
                                    >
                                        <span>Detail</span>
                                        <ChevronRight size={13} />
                                    </Link>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)]">
                        <div className="mb-5 pb-4 border-b border-[var(--border)]">
                            <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                Calon Anggota Masuk
                            </h2>
                            <p className="text-xs text-[var(--text-secondary)]">
                                Siswa yang baru mendaftar melalui website publik
                            </p>
                        </div>

                        <div className="space-y-3">
                            {calonAnggotaTerbaru.map((calon) => (
                                <div
                                    key={calon.id}
                                    className="p-4 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] flex items-center justify-between gap-3"
                                >
                                    <div>
                                        <h4 className="text-sm font-semibold text-[var(--text)]">
                                            {calon.nama_lengkap}
                                        </h4>
                                        <p className="font-mono text-[11px] text-[var(--text-secondary)]">
                                            {calon.kelas} • {calon.no_hp}
                                        </p>
                                    </div>
                                    <span
                                        className={`px-2.5 py-1 rounded-[4px] border font-mono text-[10px] uppercase tracking-[0.1em] ${
                                            calon.status === 'diterima'
                                                ? 'border-[var(--accent)] text-[var(--accent)] bg-[var(--surface)]'
                                                : calon.status === 'ditolak'
                                                ? 'border-red-600/40 text-red-600 bg-[var(--surface)]'
                                                : 'border-[var(--border)] text-[var(--text-secondary)] bg-[var(--surface)]'
                                        }`}
                                    >
                                        {calon.status === 'diterima'
                                            ? 'Diterima'
                                            : calon.status === 'ditolak'
                                            ? 'Ditolak'
                                            : 'Menunggu Admin'}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                {/* Kolom Kanan */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)]">
                        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
                            <h2 className="font-serif text-xl font-semibold text-[var(--text)]">
                                Dokumentasi Terbaru
                            </h2>
                            <Link
                                href="/kegiatan/dokumentasi"
                                className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--btn-primary)] hover:underline"
                            >
                                Galeri
                            </Link>
                        </div>

                        <div className="space-y-3">
                            {dokumentasiTerbaru.map((dok) => (
                                <div
                                    key={dok.id}
                                    className="p-3 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] flex items-center gap-3"
                                >
                                    {dok.file_path ? (
                                        <img
                                            src={dok.file_path}
                                            alt={dok.judul}
                                            className="w-12 h-12 rounded-[4px] object-cover shrink-0 border border-[var(--border)]"
                                        />
                                    ) : (
                                        <div className="w-12 h-12 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-[var(--btn-primary)] flex items-center justify-center shrink-0">
                                            <ImageIcon size={18} />
                                        </div>
                                    )}
                                    <div className="min-w-0">
                                        <h4 className="text-xs sm:text-sm font-semibold text-[var(--text)] truncate">
                                            {dok.judul}
                                        </h4>
                                        <p className="font-mono text-[10px] text-[var(--text-secondary)] truncate">
                                            {dok.kegiatan?.nama_kegiatan || 'Kegiatan FKTP'}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-[#0A1128] dark:bg-[#0E1733] text-white rounded-[4px] p-6 border border-[#1F2B52] space-y-3">
                        <h3 className="font-serif text-xl font-semibold text-white">
                            Tugas Pengurus Ekskul
                        </h3>
                        <p className="text-xs text-[#98A4C4] leading-[1.7]">
                            Pengurus bertanggung jawab atas koordinasi kehadiran siswa, pengelolaan arsip kegiatan, dan pendataan anggota baru FKTP.
                        </p>
                        <div className="pt-2">
                            <Link
                                href="/kegiatan"
                                className="w-full py-2.5 px-4 rounded-[4px] bg-[#39FF88] text-[#070D1F] hover:bg-white font-mono text-[11px] uppercase tracking-[0.12em] font-semibold flex items-center justify-center gap-2 transition-colors"
                            >
                                <span>Kelola Kegiatan Ekskul</span>
                                <ArrowRight size={14} />
                            </Link>
                        </div>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
