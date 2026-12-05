import { useEffect, useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import { Berita, KategoriBerita, Kegiatan, PaginatedData } from '@/types';
import PublicLayout from '@/Layouts/PublicLayout';
import NewsCard from '@/Components/NewsCard';
import UpcomingAgendaWidget from '@/Components/Sidebar/UpcomingAgendaWidget';
import PopularTopicsWidget from '@/Components/Sidebar/PopularTopicsWidget';
import StatsHighlightWidget from '@/Components/Sidebar/StatsHighlightWidget';
import {
    ArrowRight,
    Calendar,
    ChevronDown,
    ChevronRight,
    Clock,
    Home,
    LayoutGrid,
    Newspaper,
    Search,
    ShieldCheck,
    SlidersHorizontal,
    Trophy,
} from '@/Components/Icons';

interface BeritaIndexProps {
    featured: Berita | null;
    beritaList: PaginatedData<Berita>;
    kategoriList: KategoriBerita[];
    upcomingEvents: Kegiatan[];
    filters: {
        q: string | null;
        kategori: string;
        periode: string;
    };
}

export default function BeritaIndex({
    featured,
    beritaList,
    kategoriList,
    upcomingEvents,
    filters,
}: BeritaIndexProps) {
    const [search, setSearch] = useState(filters.q || '');
    const [periode, setPeriode] = useState(filters.periode || 'all');
    const [activeKategori, setActiveKategori] = useState(filters.kategori || 'all');

    useEffect(() => {
        const trimmed = search.trim();
        const current = (filters.q || '').trim();
        if (trimmed === current) return;
        const timer = window.setTimeout(() => {
            router.get(
                '/berita',
                { q: trimmed, kategori: activeKategori, periode },
                { preserveState: true, preserveScroll: true, replace: true },
            );
        }, 300);
        return () => window.clearTimeout(timer);
    }, [search]);

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            '/berita',
            { q: search, kategori: activeKategori, periode },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handleCategoryClick = (slug: string) => {
        setActiveKategori(slug);
        router.get(
            '/berita',
            { q: search, kategori: slug, periode },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    const handlePeriodeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const val = e.target.value;
        setPeriode(val);
        router.get(
            '/berita',
            { q: search, kategori: activeKategori, periode: val },
            { preserveState: true, preserveScroll: true, replace: true },
        );
    };

    function formatDate(dateStr?: string | null) {
        if (!dateStr) return 'Terbaru';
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
            <Head title="Berita & Warta Kegiatan FKTP" />

            <div className="flex flex-col w-full">
                {/* 01 // HEADER & FILTER WORKSPACE */}
                <section className="w-full bg-[var(--surface)] border-b border-[var(--border)] py-12 lg:py-16">
                    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                            <nav
                                aria-label="Breadcrumb"
                                className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]"
                            >
                                <Link href="/" className="hover:text-[var(--btn-primary)] transition-colors inline-flex items-center gap-1.5">
                                    <Home size={13} />
                                    <span>Beranda</span>
                                </Link>
                                <ChevronRight size={13} />
                                <span className="text-[var(--text)] font-semibold">Berita</span>
                            </nav>

                            <span className="px-3 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]">
                                Pusat Informasi Siswa
                            </span>
                        </div>

                        <div className="max-w-4xl space-y-4">
                            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)]">
                                LIPUTAN &amp; AGENDA TERKINI
                            </div>
                            <h1 className="font-serif text-[40px] sm:text-[54px] font-semibold text-[var(--text)] leading-[1.06]">
                                Berita, Prestasi, dan Agenda Kegiatan FKTP
                            </h1>
                            <p className="text-[17px] text-[var(--text-secondary)] leading-[1.7] max-w-3xl">
                                Dokumentasi jejak langkah inspiratif pelajar, pengumuman jadwal resmi, liputan inovasi ekstrakurikuler, serta panggung perayaan prestasi siswa di lingkungan FKTP Bandung.
                            </p>
                        </div>

                        {/* Search & Period Filter */}
                        <div className="mt-10 bg-[var(--bg)] border border-[var(--border)] rounded-[4px] p-4 sm:p-6">
                            <form
                                onSubmit={handleSearchSubmit}
                                className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center"
                            >
                                <div className="md:col-span-6 relative">
                                    <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                                    <input
                                        type="text"
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="Cari artikel, liputan lomba, atau topik kegiatan..."
                                        className="w-full pl-10 pr-4 py-3 bg-[var(--surface)] rounded-[4px] border border-[var(--border)] text-[15px] text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--btn-primary)]"
                                    />
                                </div>
                                <div className="md:col-span-3 relative">
                                    <Calendar size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none" />
                                    <select
                                        value={periode}
                                        onChange={handlePeriodeChange}
                                        aria-label="Filter Periode"
                                        className="w-full pl-10 pr-9 py-3 bg-[var(--surface)] rounded-[4px] border border-[var(--border)] font-mono text-xs uppercase tracking-[0.08em] text-[var(--text)] focus:outline-none focus:border-[var(--btn-primary)] appearance-none cursor-pointer"
                                    >
                                        <option value="all">Semua Periode</option>
                                        <option value="2025-mei">Mei 2025</option>
                                        <option value="2025-apr">April 2025</option>
                                        <option value="2025-mar">Maret 2025</option>
                                        <option value="2024">Arsip 2024</option>
                                    </select>
                                    <ChevronDown size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] pointer-events-none" />
                                </div>
                                <div className="md:col-span-3">
                                    <button
                                        type="submit"
                                        className="editorial-btn-primary w-full py-3 px-5 flex items-center justify-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em]"
                                    >
                                        <SlidersHorizontal size={14} />
                                        <span>Terapkan Filter</span>
                                    </button>
                                </div>
                            </form>

                            {/* Category Filter Strip */}
                            <div className="mt-4 pt-4 border-t border-[var(--border)] flex items-center gap-2 overflow-x-auto no-scrollbar">
                                <button
                                    type="button"
                                    onClick={() => handleCategoryClick('all')}
                                    className={`shrink-0 px-3.5 py-1.5 rounded-[4px] border font-mono text-[11px] uppercase tracking-[0.1em] transition-colors inline-flex items-center gap-1.5 ${
                                        activeKategori === 'all'
                                            ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                            : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--btn-primary)] hover:text-[var(--text)]'
                                    }`}
                                >
                                    <LayoutGrid size={13} />
                                    <span>Semua</span>
                                </button>
                                {kategoriList.map((kat) => (
                                    <button
                                        key={kat.slug}
                                        type="button"
                                        onClick={() => handleCategoryClick(kat.slug)}
                                        className={`shrink-0 px-3.5 py-1.5 rounded-[4px] border font-mono text-[11px] uppercase tracking-[0.1em] transition-colors inline-flex items-center gap-2 ${
                                            activeKategori === kat.slug
                                                ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--btn-primary)] hover:text-[var(--text)]'
                                        }`}
                                    >
                                        <span>{kat.nama}</span>
                                        {kat.berita_count !== undefined && (
                                            <span className="opacity-70">[{kat.berita_count}]</span>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* 02 // FEATURED HIGHLIGHT */}
                {featured && (
                    <section className="w-full py-12 lg:py-16 bg-[var(--bg)] border-b border-[var(--border)]">
                        <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                            <div className="flex flex-wrap items-end justify-between gap-4 mb-6">
                                <div>
                                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--accent)]">
                                        PILIHAN REDAKSI
                                    </span>
                                    <h2 className="font-serif text-3xl font-semibold text-[var(--text)] mt-1">
                                        Berita Sorotan Utama
                                    </h2>
                                </div>
                                <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                                    Update Terhangat
                                </span>
                            </div>

                            <article className="editorial-card overflow-hidden">
                                <div className="grid grid-cols-1 lg:grid-cols-12">
                                    <div className="lg:col-span-7 relative overflow-hidden min-h-[280px] lg:min-h-[420px] border-b lg:border-b-0 lg:border-r border-[var(--border)] bg-[var(--surface-alt)]">
                                        <img
                                            src={featured.gambar_utama}
                                            alt={featured.judul}
                                            className="w-full h-full object-cover"
                                        />
                                        <div className="absolute top-4 left-4 flex flex-wrap items-center gap-2">
                                            <span className="px-3 py-1 rounded-[4px] bg-[#047857] text-white font-mono text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-1.5">
                                                <Trophy size={12} />
                                                <span>{featured.kategori?.nama ?? 'PRESTASI UNGGULAN'}</span>
                                            </span>
                                            <span className="px-3 py-1 rounded-[4px] bg-[#0A1128] text-white font-mono text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-1.5">
                                                <Clock size={12} />
                                                <span>{featured.estimasi_baca}</span>
                                            </span>
                                        </div>
                                    </div>

                                    <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-3 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                                                <span className="inline-flex items-center gap-1.5 text-[var(--btn-primary)] font-semibold">
                                                    <ShieldCheck size={14} />
                                                    <span>Humas FKTP</span>
                                                </span>
                                                <span>•</span>
                                                <time>{formatDate(featured.published_at)}</time>
                                            </div>
                                            <Link href={`/berita/${featured.slug}`} className="block group">
                                                <h3 className="font-serif text-3xl font-semibold text-[var(--text)] group-hover:text-[var(--btn-primary)] transition-colors leading-[1.15]">
                                                    {featured.judul}
                                                </h3>
                                            </Link>
                                            <p className="text-[16px] text-[var(--text-secondary)] leading-[1.7]">
                                                {featured.ringkasan}
                                            </p>
                                        </div>

                                        <div className="pt-5 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
                                            <div>
                                                <div className="text-sm font-semibold text-[var(--text)]">
                                                    Redaksi Pers Siswa
                                                </div>
                                                <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                                                    Divisi Media &amp; Publikasi
                                                </div>
                                            </div>
                                            <Link
                                                href={`/berita/${featured.slug}`}
                                                className="editorial-btn-primary px-5 py-2.5 inline-flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em]"
                                            >
                                                <span>Baca Selengkapnya</span>
                                                <ArrowRight size={14} />
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            </article>
                        </div>
                    </section>
                )}

                {/* 03 // MAIN GRID + STICKY SIDEBAR */}
                <section className="w-full py-12 lg:py-16 bg-[var(--surface)]">
                    <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                            <div className="lg:col-span-8 space-y-8">
                                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border)]">
                                    <h2 className="font-serif text-3xl font-semibold text-[var(--text)] flex items-center gap-2.5">
                                        <Newspaper size={22} className="text-[var(--btn-primary)]" />
                                        <span>Daftar Berita &amp; Liputan Terkini</span>
                                    </h2>
                                    <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                                        {beritaList.data.length} / {beritaList.total} Berita
                                    </span>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {beritaList.data.map((item) => (
                                        <NewsCard key={item.id} berita={item} />
                                    ))}
                                </div>

                                {beritaList.links && beritaList.links.length > 3 && (
                                    <div className="pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
                                        <div className="font-mono text-[11px] uppercase tracking-[0.1em] text-[var(--text-secondary)]">
                                            Halaman <strong className="text-[var(--text)]">{beritaList.current_page}</strong> dari{' '}
                                            <strong className="text-[var(--text)]">{beritaList.last_page}</strong>
                                        </div>
                                        <nav className="flex flex-wrap items-center gap-1.5" aria-label="Navigasi Halaman Berita">
                                            {beritaList.links.map((link, idx) => {
                                                if (!link.url) {
                                                    return (
                                                        <span
                                                            key={idx}
                                                            className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-[var(--text-secondary)] opacity-40 cursor-not-allowed font-mono text-xs"
                                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                                        />
                                                    );
                                                }
                                                return (
                                                    <Link
                                                        key={idx}
                                                        href={link.url}
                                                        className={`px-3 py-1.5 rounded-[4px] border font-mono text-xs transition-colors ${
                                                            link.active
                                                                ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)] font-semibold'
                                                                : 'bg-[var(--bg)] border-[var(--border)] text-[var(--text)] hover:border-[var(--btn-primary)]'
                                                        }`}
                                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                                    />
                                                );
                                            })}
                                        </nav>
                                    </div>
                                )}
                            </div>

                            <aside className="lg:col-span-4 space-y-6 w-full lg:sticky lg:top-8">
                                <UpcomingAgendaWidget events={upcomingEvents} />
                                <PopularTopicsWidget />
                                <StatsHighlightWidget />
                            </aside>
                        </div>
                    </div>
                </section>
            </div>
        </PublicLayout>
    );
}
