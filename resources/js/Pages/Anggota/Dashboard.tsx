import { Head, Link, usePage } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import { Kegiatan, PageProps } from '@/types';
import {
    ArrowRight,
    Calendar,
    CalendarCheck,
    ImageIcon,
    MapPin,
    ShieldCheck,
    UserCheck,
    UserCog,
} from '@/Components/Icons';

interface AnggotaProfileData {
    kelas: string;
    jurusan: string | null;
    angkatan: string | null;
    status: string;
    minat_bakat: string | null;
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
    profile: AnggotaProfileData | null;
    stats: {
        status_keanggotaan: string;
        kelas: string;
        jurusan: string;
        angkatan: string;
        kegiatan_mendatang: number;
        total_dokumentasi: number;
    };
    agendaMendatang: Kegiatan[];
    dokumentasiTerbaru: DokumentasiItem[];
}

export default function AnggotaDashboard({
    profile,
    stats,
    agendaMendatang,
    dokumentasiTerbaru,
}: Props) {
    const { props } = usePage<PageProps>();
    const user = props.auth?.user;

    return (
        <DashboardLayout
            title="Area Anggota FKTP"
            description="Informasi keanggotaan resmi, agenda kumpul ekskul, dan dokumentasi kegiatan FKTP Bandung"
        >
            <Head title="Dashboard Anggota - FKTP Bandung" />

            {/* Kartu Identitas Digital Anggota */}
            <div className="rounded-[4px] bg-[#0A1128] dark:bg-[#0E1733] p-6 sm:p-8 text-white border border-[#1F2B52]">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                    <div className="flex items-center gap-5">
                        <div className="w-16 h-16 rounded-[4px] bg-[#1E3A8A] border border-[#39FF88]/40 text-[#39FF88] flex items-center justify-center font-mono font-bold text-xl uppercase shrink-0">
                            {user?.name ? user.name.substring(0, 2) : 'AG'}
                        </div>
                        <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2.5">
                                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-white">
                                    {user?.name}
                                </h2>
                                <span className="px-2.5 py-0.5 rounded-[4px] font-mono text-[10px] uppercase tracking-[0.12em] bg-[#0E1733] dark:bg-[#070D1F] text-[#39FF88] border border-[#1F2B52] inline-flex items-center gap-1">
                                    <ShieldCheck size={12} />
                                    <span>Anggota Aktif</span>
                                </span>
                            </div>
                            <p className="text-sm text-[#DCE3F5]">
                                {profile?.kelas || stats.kelas} {profile?.jurusan ? `• ${profile.jurusan}` : ''}
                            </p>
                            {profile?.angkatan && (
                                <p className="font-mono text-[11px] uppercase tracking-[0.1em] text-[#98A4C4]">
                                    Angkatan {profile.angkatan}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                        <Link
                            href="/kegiatan"
                            className="px-4 py-2.5 rounded-[4px] bg-[#39FF88] text-[#070D1F] hover:bg-white font-mono text-[11px] uppercase tracking-[0.12em] font-semibold transition-colors inline-flex items-center gap-2"
                        >
                            <Calendar size={14} />
                            <span>Ikuti Kegiatan</span>
                        </Link>
                        <Link
                            href={route('profile.edit')}
                            className="px-4 py-2.5 rounded-[4px] bg-transparent hover:bg-white/10 text-white border border-[#1F2B52] font-mono text-[11px] uppercase tracking-[0.12em] transition-colors inline-flex items-center gap-2"
                        >
                            <UserCog size={14} />
                            <span>Edit Profil &amp; Password</span>
                        </Link>
                    </div>
                </div>

                {profile?.minat_bakat && (
                    <div className="mt-5 pt-4 border-t border-[#1F2B52] text-xs sm:text-sm text-[#DCE3F5] flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#39FF88]">
                            Minat &amp; Keahlian:
                        </span>
                        <span>{profile.minat_bakat}</span>
                    </div>
                )}
            </div>

            {/* Quick Stat Ledger */}
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
                <div className="p-5 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--btn-primary)] flex items-center justify-center shrink-0">
                        <UserCheck size={18} />
                    </div>
                    <div>
                        <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                            Status Anggota
                        </div>
                        <div className="font-serif text-2xl font-semibold text-[var(--text)] capitalize">
                            {stats.status_keanggotaan}
                        </div>
                    </div>
                </div>

                <div className="p-5 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)] flex items-center justify-center shrink-0">
                        <Calendar size={18} />
                    </div>
                    <div>
                        <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                            Agenda Mendatang
                        </div>
                        <div className="font-serif text-2xl font-semibold text-[var(--text)]">
                            {stats.kegiatan_mendatang} Kegiatan
                        </div>
                    </div>
                </div>

                <div className="p-5 flex items-center gap-4">
                    <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--btn-primary)] flex items-center justify-center shrink-0">
                        <ImageIcon size={18} />
                    </div>
                    <div>
                        <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                            Arsip Dokumentasi
                        </div>
                        <div className="font-serif text-2xl font-semibold text-[var(--text)]">
                            {stats.total_dokumentasi} Foto / Video
                        </div>
                    </div>
                </div>
            </div>

            {/* Grid Konten */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-8 space-y-6">
                    <div className="bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)]">
                        <div className="flex items-center justify-between mb-5 pb-4 border-b border-[var(--border)]">
                            <div>
                                <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    Jadwal Kegiatan &amp; Kumpul Rutin
                                </h3>
                                <p className="text-xs text-[var(--text-secondary)]">
                                    Agenda resmi dan latihan rutin FKTP yang dapat Anda ikuti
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

                        {agendaMendatang.length === 0 ? (
                            <div className="py-12 text-center text-[var(--text-secondary)] bg-[var(--bg)] rounded-[4px] border border-[var(--border)]">
                                <CalendarCheck size={28} className="mx-auto mb-2 opacity-40" />
                                <p className="text-sm font-semibold text-[var(--text)]">
                                    Belum ada agenda kegiatan mendatang.
                                </p>
                                <p className="text-xs mt-1">
                                    Jadwal kumpul dan pelatihan terbaru akan diumumkan oleh pengurus.
                                </p>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                {agendaMendatang.map((item) => (
                                    <div
                                        key={item.id}
                                        className="p-4 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-[var(--btn-primary)] transition-colors"
                                    >
                                        <div className="space-y-1.5">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="px-2 py-0.5 rounded-[4px] font-mono text-[10px] uppercase tracking-[0.1em] bg-[var(--surface)] border border-[var(--border)] text-[var(--btn-primary)]">
                                                    {item.kategori?.nama || 'Kegiatan'}
                                                </span>
                                                <h4 className="font-serif text-xl font-semibold text-[var(--text)]">
                                                    {item.nama_kegiatan}
                                                </h4>
                                            </div>
                                            <p className="font-mono text-[11px] text-[var(--text-secondary)] flex flex-wrap items-center gap-4">
                                                <span className="inline-flex items-center gap-1.5">
                                                    <Calendar size={13} className="text-[var(--btn-primary)]" />
                                                    <span>
                                                        {item.tanggal_mulai
                                                            ? new Date(item.tanggal_mulai).toLocaleDateString('id-ID', {
                                                                  weekday: 'short',
                                                                  year: 'numeric',
                                                                  month: 'short',
                                                                  day: 'numeric',
                                                              })
                                                            : '-'}
                                                    </span>
                                                </span>
                                                <span className="inline-flex items-center gap-1.5">
                                                    <MapPin size={13} className="text-[var(--btn-primary)]" />
                                                    <span>{item.lokasi || 'FKTP Hall'}</span>
                                                </span>
                                            </p>
                                        </div>

                                        <Link
                                            href="/kegiatan"
                                            className="editorial-btn-secondary px-4 py-2 font-mono text-[10px] uppercase tracking-[0.12em] shrink-0 self-start sm:self-center"
                                        >
                                            Detail Info
                                        </Link>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* Kolom Kanan */}
                <div className="lg:col-span-4 space-y-6">
                    <div className="bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)]">
                        <div className="flex items-center justify-between mb-4 pb-3 border-b border-[var(--border)]">
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">
                                Galeri Kegiatan
                            </h3>
                            <Link
                                href="/kegiatan/dokumentasi"
                                className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--btn-primary)] hover:underline"
                            >
                                Lihat Semua
                            </Link>
                        </div>

                        {dokumentasiTerbaru.length === 0 ? (
                            <div className="py-8 text-center text-[var(--text-secondary)] text-xs">
                                Belum ada foto dokumentasi.
                            </div>
                        ) : (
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
                                                {dok.kegiatan?.nama_kegiatan || 'FKTP Bandung'}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)] border-l-4 border-l-[var(--accent)] space-y-2.5">
                        <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)] font-semibold">
                            <ShieldCheck size={16} />
                            <span>Komitmen Anggota FKTP</span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] leading-[1.7]">
                            Setiap anggota diharapkan hadir tepat waktu dalam kumpul rutin, aktif berkolaborasi dalam proyek sains/teknologi, serta menjunjung tinggi kedisiplinan dan kekeluargaan.
                        </p>
                    </div>
                </div>
            </div>
        </DashboardLayout>
    );
}
