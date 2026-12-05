import { Head, Link } from '@inertiajs/react';
import { Berita, KategoriBerita, Kegiatan } from '@/types';
import PublicLayout from '@/Layouts/PublicLayout';
import NewsCard from '@/Components/NewsCard';
import UpcomingAgendaWidget from '@/Components/Sidebar/UpcomingAgendaWidget';
import PopularTopicsWidget from '@/Components/Sidebar/PopularTopicsWidget';
import StatsHighlightWidget from '@/Components/Sidebar/StatsHighlightWidget';
import JoinCommunityCtaWidget from '@/Components/Sidebar/JoinCommunityCtaWidget';
import {
    ArrowRight,
    Calendar,
    Camera,
    ChevronRight,
    Clock,
    Cpu,
    Eye,
    Newspaper,
    Radio,
    Send,
    ShieldCheck,
    Trophy,
    UserPlus,
    Users,
} from '@/Components/Icons';

interface HomeProps {
    featuredNews: Berita | null;
    latestNews: Berita[];
    categories: KategoriBerita[];
    upcomingEvents: Kegiatan[];
    stats: {
        totalTropi: string;
        totalProyek: string;
        totalAnggota: string;
    };
}

export default function Home({
    featuredNews,
    latestNews,
    upcomingEvents,
    stats,
}: HomeProps) {
    function formatDate(dateStr: string) {
        try {
            return new Date(dateStr).toLocaleDateString('id-ID', {
                day: 'numeric',
                month: 'long',
                year: 'numeric',
            });
        } catch {
            return dateStr;
        }
    }

    return (
        <PublicLayout>
            <Head title="Website Resmi Ekstrakurikuler FKTP SMKN 1 Cimahi" />

            <div className="flex flex-col w-full">
                {/* HERO ASIMETRIS */}
                <section className="relative w-full bg-[var(--surface)] border-b border-[var(--border)] overflow-hidden py-12 sm:py-16 lg:py-20">
                    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                        {/* Asymmetric 12-Col Split */}
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
                            {/* Left Column: Large Left-Aligned Serif Title & Actions (8 cols) */}
                            <div className="lg:col-span-8 space-y-8">
                                <h1 className="font-serif text-[42px] sm:text-[56px] lg:text-[64px] font-semibold text-[var(--text)] leading-[1.04] tracking-[-0.015em] text-left">
                                    Wadah Kreasi, Prestasi, dan Jejak Karya Siswa FKTP
                                </h1>

                                <p className="text-[17px] sm:text-[18px] text-[var(--text-secondary)] leading-[1.7] max-w-2xl">
                                    Forum Kancah Teknologi Pembangunan SMKN 1 Cimahi mengembangkan potensi siswa melalui riset teknologi terapan, kepemimpinan, dan inovasi rekayasa, serta menorehkan prestasi di tingkat regional maupun nasional.
                                </p>

                                <div className="pt-2 flex flex-wrap items-center gap-4">
                                    <Link
                                        href="/pendaftaran"
                                        className="editorial-btn-primary px-6 py-3.5 inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.08em]"
                                    >
                                        <UserPlus size={16} />
                                        <span>Daftar User</span>
                                    </Link>
                                    <Link
                                        href="/kegiatan"
                                        className="editorial-btn-secondary px-6 py-3.5 inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.08em]"
                                    >
                                        <Calendar size={16} className="text-[var(--btn-primary)]" />
                                        <span>Jelajahi Kegiatan</span>
                                    </Link>
                                    <Link
                                        href="/berita"
                                        className="px-4 py-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] hover:text-[var(--btn-primary)] transition-colors"
                                    >
                                        <span>Lihat Berita</span>
                                        <ArrowRight size={15} />
                                    </Link>
                                </div>
                            </div>

                            {/* Right Column: Thin SVG Circuit Visual & Spec Telemetry Ledger (4 cols) */}
                            <div className="lg:col-span-4 space-y-6">
                                <div className="relative rounded-[4px] border border-[var(--border)] bg-[var(--bg)] p-6 overflow-hidden">
                                    <div className="flex items-center justify-between mb-4">
                                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                            SMKN 1 Cimahi
                                        </span>
                                        <Cpu size={14} className="text-[var(--accent)]" />
                                    </div>

                                    {/* Precision Thin SVG Circuit Board Visual */}
                                    <svg
                                        viewBox="0 0 320 180"
                                        fill="none"
                                        xmlns="http://www.w3.org/2000/svg"
                                        className="w-full h-auto"
                                        aria-hidden="true"
                                    >
                                        <path
                                            d="M0 45H320M0 90H320M0 135H320M80 0V180M160 0V180M240 0V180"
                                            stroke="currentColor"
                                            className="text-[var(--border)]"
                                            strokeWidth="0.75"
                                            strokeDasharray="3 3"
                                        />
                                        <path
                                            d="M20 45H96L120 69H200L224 45H296"
                                            stroke="currentColor"
                                            className="text-[var(--btn-primary)]"
                                            strokeWidth="1.25"
                                        />
                                        <path
                                            d="M20 90H80L104 114H184L208 90H300"
                                            stroke="currentColor"
                                            className="text-[var(--text-secondary)]"
                                            strokeWidth="1"
                                        />
                                        <path
                                            d="M44 135H136L160 111H240L264 135H300"
                                            stroke="currentColor"
                                            className="text-[var(--btn-primary)]"
                                            strokeWidth="1.15"
                                        />
                                        <path
                                            d="M160 20V69M160 111V162"
                                            stroke="currentColor"
                                            className="text-[var(--text-secondary)]"
                                            strokeWidth="1"
                                        />
                                        <rect
                                            x="126"
                                            y="69"
                                            width="68"
                                            height="42"
                                            rx="2"
                                            fill="var(--surface)"
                                            stroke="currentColor"
                                            className="text-[var(--btn-primary)]"
                                            strokeWidth="1.25"
                                        />
                                        <text
                                            x="160"
                                            y="94"
                                            textAnchor="middle"
                                            fill="currentColor"
                                            className="text-[var(--text)] font-sans font-semibold"
                                            fontSize="10"
                                            letterSpacing="1.5"
                                        >
                                            FKTP
                                        </text>
                                        <circle cx="20" cy="45" r="3.5" fill="var(--surface)" stroke="var(--btn-primary)" strokeWidth="1.25" />
                                        <circle cx="296" cy="45" r="3.5" fill="var(--accent)" />
                                        <circle cx="20" cy="90" r="3" fill="var(--surface)" stroke="var(--text-secondary)" strokeWidth="1" />
                                        <circle cx="300" cy="90" r="3.5" fill="var(--surface)" stroke="var(--btn-primary)" strokeWidth="1.25" />
                                        <circle cx="44" cy="135" r="3.5" fill="var(--accent)" />
                                        <circle cx="300" cy="135" r="3" fill="var(--surface)" stroke="var(--btn-primary)" strokeWidth="1.25" />
                                        <circle cx="160" cy="20" r="3" fill="var(--accent)" />
                                        <circle cx="160" cy="162" r="3" fill="var(--surface)" stroke="var(--btn-primary)" strokeWidth="1.25" />
                                    </svg>
                                </div>

                                {/* Editorial Telemetry Ledger */}
                                <div className="rounded-[4px] border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)]">
                                    <div className="px-5 py-4 flex items-baseline justify-between gap-4">
                                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                            Kejuaraan &amp; Prestasi
                                        </span>
                                        <span className="font-serif text-2xl font-semibold text-[var(--text)]">
                                            {stats.totalTropi}
                                        </span>
                                    </div>
                                    <div className="px-5 py-4 flex items-baseline justify-between gap-4">
                                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                            Karya Inovasi Siswa
                                        </span>
                                        <span className="font-serif text-2xl font-semibold text-[var(--text)]">
                                            {stats.totalProyek}
                                        </span>
                                    </div>
                                    <div className="px-5 py-4 flex items-baseline justify-between gap-4">
                                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                            Anggota Aktif
                                        </span>
                                        <span className="font-serif text-2xl font-semibold text-[var(--accent)]">
                                            {stats.totalAnggota}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </section>

                {/* BERITA SOROTAN UTAMA */}
                {featuredNews && (
                    <section className="w-full py-16 lg:py-20 bg-[var(--bg)] border-b border-[var(--border)]">
                        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                            <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
                                <div>
                                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-2">
                                        Sorotan Redaksi
                                    </div>
                                    <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)]">
                                        Berita Sorotan Utama
                                    </h2>
                                </div>
                                <Link
                                    href="/berita"
                                    className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)] hover:underline inline-flex items-center gap-1.5"
                                >
                                    <span>Semua Berita</span>
                                    <ArrowRight size={14} />
                                </Link>
                            </div>

                            <article className="editorial-card overflow-hidden">
                                <div className="grid grid-cols-1 lg:grid-cols-12">
                                    <div className="lg:col-span-7 relative overflow-hidden min-h-[280px] lg:min-h-[440px] border-b lg:border-b-0 lg:border-r border-[var(--border)] bg-[var(--surface-alt)]">
                                        <img
                                            src={featuredNews.gambar_utama}
                                            alt={featuredNews.judul}
                                            className="w-full h-full object-cover transition-transform duration-300 ease-out hover:scale-[1.02]"
                                        />
                                        <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                                            <span className="px-3 py-1 rounded-[4px] bg-[#047857] text-white text-[11px] font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-1.5">
                                                <Trophy size={12} />
                                                <span>{featuredNews.kategori?.nama ?? 'Sorotan Utama'}</span>
                                            </span>
                                            <span className="px-3 py-1 rounded-[4px] bg-[#0A1128] text-white text-[11px] font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-1.5">
                                                <Clock size={12} />
                                                <span>{featuredNews.estimasi_baca}</span>
                                            </span>
                                        </div>
                                    </div>

                                    <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-8">
                                        <div className="space-y-4">
                                            <div className="flex flex-wrap items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                                <span className="inline-flex items-center gap-1.5 text-[var(--btn-primary)]">
                                                    <ShieldCheck size={14} />
                                                    <span>Humas FKTP</span>
                                                </span>
                                                <span>•</span>
                                                <time>{formatDate(featuredNews.published_at)}</time>
                                            </div>

                                            <Link href={`/berita/${featuredNews.slug}`} className="block group">
                                                <h3 className="font-serif text-3xl sm:text-[34px] font-semibold text-[var(--text)] group-hover:text-[var(--btn-primary)] transition-colors leading-[1.15]">
                                                    {featuredNews.judul}
                                                </h3>
                                            </Link>

                                            <p className="text-[16px] text-[var(--text-secondary)] leading-[1.7] line-clamp-4">
                                                {featuredNews.ringkasan}
                                            </p>

                                            <div className="grid grid-cols-2 gap-4 pt-2">
                                                <div className="p-3 rounded-[4px] border border-[var(--border)] bg-[var(--bg)]">
                                                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                                        Waktu Baca
                                                    </div>
                                                    <div className="font-serif text-xl font-semibold text-[var(--text)] mt-1">
                                                        {featuredNews.estimasi_baca}
                                                    </div>
                                                </div>
                                                <div className="p-3 rounded-[4px] border border-[var(--border)] bg-[var(--bg)]">
                                                    <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                                        Pembaca
                                                    </div>
                                                    <div className="font-serif text-xl font-semibold text-[var(--text)] mt-1 flex items-center gap-1.5">
                                                        <Eye size={16} className="text-[var(--btn-primary)]" />
                                                        <span>{featuredNews.jumlah_pembaca.toLocaleString('id-ID')}</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div className="pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
                                            <div>
                                                <div className="text-sm font-semibold text-[var(--text)]">
                                                    Redaksi FKTP
                                                </div>
                                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                                    Divisi Media
                                                </div>
                                            </div>
                                            <Link
                                                href={`/berita/${featuredNews.slug}`}
                                                className="editorial-btn-primary px-5 py-2.5 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em]"
                                            >
                                                <span>Baca Lengkap</span>
                                                <ArrowRight size={14} />
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        </div>
                    </section>
                )}

                {/* ARSIP WARTA & SIDEBAR */}
                <section className="w-full py-16 lg:py-20 bg-[var(--surface)] border-b border-[var(--border)]">
                    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                            <div className="lg:col-span-8 space-y-8">
                                <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-[var(--border)]">
                                    <div>
                                        <div className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-2">
                                            <Newspaper size={14} />
                                            <span>Kabar &amp; Liputan Terkini</span>
                                        </div>
                                        <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)]">
                                            Berita FKTP
                                        </h2>
                                    </div>
                                    <Link
                                        href="/berita"
                                        className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)] hover:underline inline-flex items-center gap-1.5"
                                    >
                                        <span>Buka Halaman Berita</span>
                                        <ArrowRight size={14} />
                                    </Link>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {latestNews.map((news) => (
                                        <NewsCard key={news.id} berita={news} />
                                    ))}
                                </div>

                                <div className="pt-4">
                                    <Link
                                        href="/berita"
                                        className="editorial-btn-secondary px-6 py-3 inline-flex items-center gap-2.5 text-xs font-semibold uppercase tracking-[0.08em]"
                                    >
                                        <span>Jelajahi Seluruh Arsip Berita</span>
                                        <ArrowRight size={14} />
                                    </Link>
                                </div>
                            </div>

                            <aside className="lg:col-span-4 space-y-6 w-full lg:sticky lg:top-24 pb-12">
                                <UpcomingAgendaWidget events={upcomingEvents} />
                                <PopularTopicsWidget />
                                <StatsHighlightWidget />
                                <JoinCommunityCtaWidget />
                            </aside>
                        </div>
                    </div>
                </section>

                {/* PUSAT KEGIATAN & JADWAL KUMPUL RUTIN */}
                <section className="w-full py-16 lg:py-20 bg-[var(--bg)] border-b border-[var(--border)]">
                    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 pb-6 border-b border-[var(--border)]">
                            <div>
                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] mb-2">
                                    Eksplorasi Minat Siswa
                                </div>
                                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)]">
                                    Pusat Kegiatan FKTP
                                </h2>
                                <p className="text-[16px] text-[var(--text-secondary)] mt-2 max-w-xl leading-[1.7]">
                                    Jadwal kumpul rutin 2 hari seminggu (setiap Sabtu tetap dan 1 hari fleksibel sesuai kesepakatan), serta dokumentasi kegiatan seluruh divisi.
                                </p>
                            </div>
                            <Link
                                href="/kegiatan"
                                className="editorial-btn-primary px-5 py-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] self-start md:self-auto"
                            >
                                <span>Lihat Seluruh Kegiatan</span>
                                <ArrowRight size={14} />
                            </Link>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            {/* Feature Panel: Kumpul Rutin (7 Cols) */}
                            <Link
                                href="/kegiatan/kumpul-rutin"
                                className="lg:col-span-7 bg-[#0A1128] dark:bg-[#0E1733] text-white border border-[#1F2B52] rounded-[4px] p-8 sm:p-10 flex flex-col justify-between gap-8 group hover:border-[#39FF88] transition-colors"
                            >
                                <div className="space-y-5">
                                    <div className="flex items-center justify-between">
                                        <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#39FF88]">
                                            Pertemuan Berkala • 2 Hari Seminggu
                                        </span>
                                        <div className="w-10 h-10 rounded-[4px] border border-[#1F2B52] bg-[#0E1733] dark:bg-[#070D1F] flex items-center justify-center text-[#39FF88]">
                                            <Users size={20} />
                                        </div>
                                    </div>
                                    <h3 className="font-serif text-3xl sm:text-4xl font-semibold text-white group-hover:text-[#39FF88] transition-colors">
                                        Kumpul Rutin Mingguan
                                    </h3>
                                    <p className="text-[16px] text-[#98A4C4] leading-[1.7] max-w-xl">
                                        Dilaksanakan 2 hari setiap minggu: <strong className="text-white">Setiap Sabtu (tetap)</strong> dan <strong className="text-white">1 hari lainnya fleksibel sesuai kesepakatan</strong> bersama pembina dan pengurus.
                                    </p>
                                </div>
                                <div className="pt-6 border-t border-[#1F2B52] flex items-center justify-between text-xs font-semibold uppercase tracking-[0.08em] text-[#39FF88]">
                                    <span>Jadwal Kumpul Rutin</span>
                                    <ChevronRight size={16} className="group-hover:translate-x-1 transition-transform" />
                                </div>
                            </Link>

                            {/* Stacked Secondary Panels (5 Cols) */}
                            <div className="lg:col-span-5 flex flex-col gap-6">
                                <Link
                                    href="/kegiatan/event-khusus"
                                    className="editorial-card p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6 group"
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                                Kompetisi &amp; Expo
                                            </span>
                                            <Trophy size={18} className="text-[var(--btn-primary)]" />
                                        </div>
                                        <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--text)] group-hover:text-[var(--btn-primary)] transition-colors">
                                            Event Khusus &amp; Lomba
                                        </h3>
                                        <p className="text-[15px] text-[var(--text-secondary)] leading-[1.7]">
                                            Pekan perlombaan inovasi, showcase proyek siswa, dan festival kolaborasi lintas sekolah.
                                        </p>
                                    </div>
                                    <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)]">
                                        <span>Daftar Agenda Khusus</span>
                                        <ChevronRight size={15} className="group-hover:translate-x-1 transition-transform" />
                                    </div>
                                </Link>

                                <Link
                                    href="/kegiatan/dokumentasi"
                                    className="editorial-card p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6 group"
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                                Arsip Visual
                                            </span>
                                            <Camera size={18} className="text-[var(--btn-primary)]" />
                                        </div>
                                        <h3 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--text)] group-hover:text-[var(--btn-primary)] transition-colors">
                                            Dokumentasi &amp; Galeri
                                        </h3>
                                        <p className="text-[15px] text-[var(--text-secondary)] leading-[1.7]">
                                            Rangkuman foto, video liputan, dan rekam jejak perjuangan siswa FKTP di berbagai arena kegiatan.
                                        </p>
                                    </div>
                                    <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)]">
                                        <span>Buka Galeri Foto</span>
                                        <ChevronRight size={15} className="group-hover:translate-x-1 transition-transform" />
                                    </div>
                                </Link>
                            </div>
                        </div>
                    </div>
                </section>

                {/* SIARAN NOTIFIKASI & PENDAFTARAN */}
                <section className="w-full py-16 lg:py-20 bg-[#1E3A8A] dark:bg-[#0E1733] text-white border-b border-[#1F2B52]">
                    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
                            <div className="lg:col-span-7 space-y-5">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] border border-white/20 bg-[#0A1128]/50 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#39FF88]">
                                    <Radio size={14} />
                                    <span>Siaran Notifikasi Siswa</span>
                                </div>
                                <h2 className="font-serif text-3xl sm:text-5xl font-semibold text-white leading-[1.08]">
                                    Jangan Lewatkan Pengumuman &amp; Jadwal Seleksi Baru
                                </h2>
                                <p className="text-[16px] sm:text-[17px] text-[#DCE3F5] leading-[1.7] max-w-xl">
                                    Dapatkan kabar terkini seputar pembukaan pendaftaran anggota, agenda kumpul perdana, serta buletin prestasi langsung ke nomor WhatsApp Anda.
                                </p>
                            </div>

                            <div className="lg:col-span-5 bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] rounded-[4px] p-6 sm:p-8 space-y-4">
                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                    Pendaftaran Anggota Baru
                                </div>
                                <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    Pendaftaran Calon Anggota Baru
                                </h3>
                                <p className="text-sm text-[var(--text-secondary)] leading-[1.7]">
                                    Ingin bergabung menjadi bagian dari komunitas inovasi dan kepemimpinan FKTP SMKN 1 Cimahi? Daftarkan diri Anda sekarang melalui formulir resmi.
                                </p>
                                <Link
                                    href="/pendaftaran"
                                    className="editorial-btn-primary w-full py-3 px-5 flex items-center justify-between text-xs font-semibold uppercase tracking-[0.08em]"
                                >
                                    <span>Isi Formulir Pendaftaran</span>
                                    <Send size={15} />
                                </Link>
                                <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-secondary)] text-center pt-1">
                                    Data diverifikasi oleh Pengurus &amp; Pembina FKTP.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </PublicLayout>
    );
}
