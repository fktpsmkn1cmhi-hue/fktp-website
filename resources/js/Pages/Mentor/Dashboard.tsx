import { Head, Link } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Kegiatan } from '@/types';
import {
    ArrowRight,
    Calendar,
    FileText,
    GraduationCap,
    ImageIcon,
    MapPin,
    UserCheck,
    Users,
} from '@/Components/Icons';

interface KegiatanWithHadir extends Kegiatan {
    jumlah_kehadiran?: number;
}

interface Props {
    stats: {
        total_kegiatan_binaan: number;
        kegiatan_aktif: number;
        total_kehadiran?: number;
        laporan_tersedia: number;
        total_dokumentasi: number;
    };
    kegiatanBinaan: KegiatanWithHadir[];
    dataKumpul?: KegiatanWithHadir[];
    kegiatanLainnya: Kegiatan[];
}

export default function MentorDashboard({
    stats,
    kegiatanBinaan,
    dataKumpul = [],
    kegiatanLainnya,
}: Props) {
    return (
        <DashboardLayout
            title="Dashboard Pembina & Mentor"
            description="Pantau bimbingan teknis, absensi kehadiran kumpul rutin, dan laporan kegiatan FKTP"
        >
            <Head title="Dashboard Mentor - FKTP Bandung" />

            {/* Stat Strip */}
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)]">
                <div className="p-5 space-y-1">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                        <GraduationCap size={14} className="text-[var(--btn-primary)]" />
                        <span>Binaan</span>
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                        {stats.total_kegiatan_binaan} <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">Program</span>
                    </h3>
                </div>

                <div className="p-5 space-y-1">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                        <Calendar size={14} className="text-[var(--accent)]" />
                        <span>Agenda Aktif</span>
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                        {stats.kegiatan_aktif} <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">Jadwal</span>
                    </h3>
                </div>

                <div className="p-5 space-y-1">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                        <UserCheck size={14} className="text-[var(--btn-primary)]" />
                        <span>Hadir Kumpul</span>
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-[var(--btn-primary)]">
                        {stats.total_kehadiran || 0} <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">Orang</span>
                    </h3>
                </div>

                <div className="p-5 space-y-1">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                        <FileText size={14} className="text-[var(--btn-primary)]" />
                        <span>Laporan</span>
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                        {stats.laporan_tersedia} <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">Laporan</span>
                    </h3>
                </div>

                <div className="p-5 space-y-1">
                    <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                        <ImageIcon size={14} className="text-[var(--btn-primary)]" />
                        <span>Dokumentasi</span>
                    </div>
                    <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                        {stats.total_dokumentasi} <span className="font-mono text-[11px] font-normal text-[var(--text-secondary)]">Berkas</span>
                    </h3>
                </div>
            </div>

            {/* Main Content */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 space-y-6">
                    <div className="bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)]">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-5 pb-4 border-b border-[var(--border)]">
                            <div>
                                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)] mb-1">
                                    <Users size={13} />
                                    <span>Presensi &amp; Rekap Kehadiran</span>
                                </div>
                                <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    Data Kumpul &amp; Pertemuan Binaan
                                </h2>
                                <p className="text-xs text-[var(--text-secondary)]">
                                    Informasi data kumpul dan jumlah peserta/anggota yang hadir pada setiap sesi
                                </p>
                            </div>
                            <Link
                                href="/kegiatan"
                                className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--btn-primary)] hover:underline inline-flex items-center gap-1"
                            >
                                <span>Semua Jadwal</span>
                                <ArrowRight size={13} />
                            </Link>
                        </div>

                        {dataKumpul.length === 0 ? (
                            <div className="py-10 text-center text-[var(--text-secondary)] bg-[var(--bg)] rounded-[4px] border border-[var(--border)]">
                                <p className="text-sm font-medium text-[var(--text)]">Belum ada data kumpul atau pertemuan.</p>
                                <p className="text-xs mt-1">Data kegiatan kumpul dan jumlah hadir akan otomatis tampil di sini saat agenda dimulai.</p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {dataKumpul.map((item) => (
                                    <div
                                        key={item.id}
                                        className="p-4 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[var(--btn-primary)] transition-colors"
                                    >
                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="px-2 py-0.5 rounded-[4px] font-mono text-[10px] uppercase bg-[var(--surface)] text-[var(--btn-primary)] border border-[var(--border)]">
                                                    {item.kategori?.nama || 'Kumpul Rutin'}
                                                </span>
                                                <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                                                    {item.tanggal_mulai
                                                        ? new Date(item.tanggal_mulai).toLocaleDateString('id-ID', {
                                                              weekday: 'short',
                                                              year: 'numeric',
                                                              month: 'short',
                                                              day: 'numeric',
                                                          })
                                                        : '-'}
                                                </span>
                                            </div>
                                            <h4 className="font-serif text-xl font-semibold text-[var(--text)]">
                                                {item.nama_kegiatan}
                                            </h4>
                                            <div className="flex flex-wrap items-center gap-3 font-mono text-[11px] text-[var(--text-secondary)]">
                                                <span className="inline-flex items-center gap-1">
                                                    <MapPin size={12} />
                                                    <span>{item.lokasi || 'FKTP Hall'}</span>
                                                </span>
                                                {item.kuota_peserta && <span>• Kuota: {item.kuota_peserta} orang</span>}
                                            </div>
                                        </div>

                                        <div className="px-3 py-1.5 rounded-[4px] bg-[var(--surface)] text-[var(--accent)] border border-[var(--accent)] font-mono text-[11px] uppercase inline-flex items-center gap-1.5 shrink-0 self-start sm:self-center">
                                            <UserCheck size={14} />
                                            <span>{item.jumlah_kehadiran ?? 0} hadir</span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)]">
                        <div className="flex items-center justify-between mb-5 pb-4 border-b border-[var(--border)]">
                            <div>
                                <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    Kegiatan &amp; Bimbingan Saya
                                </h2>
                                <p className="text-xs text-[var(--text-secondary)]">
                                    Daftar program kerja dan latihan di bawah binaan Anda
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

                        {kegiatanBinaan.length === 0 ? (
                            <div className="py-10 text-center text-[var(--text-secondary)]">
                                <GraduationCap size={28} className="mx-auto mb-2 opacity-40" />
                                <p className="text-sm font-medium">Belum ada kegiatan yang dibina saat ini.</p>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {kegiatanBinaan.map((kegiatan) => (
                                    <div
                                        key={kegiatan.id}
                                        className="p-4 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] space-y-3"
                                    >
                                        <div className="flex items-start justify-between gap-3">
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="px-2 py-0.5 rounded-[4px] font-mono text-[10px] uppercase border border-[var(--border)] bg-[var(--surface)] text-[var(--btn-primary)]">
                                                        {kegiatan.kategori?.nama}
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded-[4px] font-mono text-[10px] uppercase border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)]">
                                                        {kegiatan.status}
                                                    </span>
                                                    <span className="px-2 py-0.5 rounded-[4px] font-mono text-[10px] uppercase border border-[var(--accent)] text-[var(--accent)]">
                                                        {kegiatan.jumlah_kehadiran ?? 0} hadir
                                                    </span>
                                                </div>
                                                <h4 className="font-serif text-xl font-semibold text-[var(--text)]">
                                                    {kegiatan.nama_kegiatan}
                                                </h4>
                                            </div>
                                            <Link
                                                href="/kegiatan"
                                                className="editorial-btn-primary px-3.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.12em] shrink-0"
                                            >
                                                Buka Detail
                                            </Link>
                                        </div>

                                        <p className="text-sm text-[var(--text-secondary)] line-clamp-2">
                                            {kegiatan.deskripsi}
                                        </p>

                                        <div className="pt-2 border-t border-[var(--border)] flex flex-wrap items-center justify-between font-mono text-[11px] text-[var(--text-secondary)] gap-2">
                                            <span className="inline-flex items-center gap-1">
                                                <Calendar size={12} />
                                                <span>
                                                    {kegiatan.tanggal_mulai
                                                        ? new Date(kegiatan.tanggal_mulai).toLocaleDateString('id-ID')
                                                        : ''}
                                                </span>
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <MapPin size={12} />
                                                <span>{kegiatan.lokasi}</span>
                                            </span>
                                            <span className="inline-flex items-center gap-1">
                                                <Users size={12} />
                                                <span>Kuota: {kegiatan.kuota_peserta ?? 'Tak terbatas'}</span>
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Kolom Kanan */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)]">
                        <h2 className="font-serif text-xl font-semibold text-[var(--text)] mb-4 pb-3 border-b border-[var(--border)]">
                            Agenda Ekskul Lainnya
                        </h2>

                        <div className="space-y-3">
                            {kegiatanLainnya.map((item) => (
                                <div
                                    key={item.id}
                                    className="p-3.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] space-y-1"
                                >
                                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]">
                                        {item.kategori?.nama}
                                    </span>
                                    <h4 className="font-serif text-lg font-semibold text-[var(--text)]">
                                        {item.nama_kegiatan}
                                    </h4>
                                    <p className="font-mono text-[10px] text-[var(--text-secondary)]">
                                        {item.tanggal_mulai ? new Date(item.tanggal_mulai).toLocaleDateString('id-ID') : ''} •{' '}
                                        {item.mentor?.name || 'Mentor FKTP'}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="bg-[#0A1128] dark:bg-[#0E1733] text-white rounded-[4px] p-6 border border-[#1F2B52] space-y-3">
                        <h3 className="font-serif text-xl font-semibold text-[#39FF88]">
                            Fasilitasi &amp; Arahan Riset
                        </h3>
                        <p className="text-xs text-[#98A4C4] leading-[1.7]">
                            Mentor bertugas memberikan bimbingan teknis berkala, mengevaluasi portofolio inovasi siswa, dan memastikan kelengkapan laporan kegiatan.
                        </p>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
