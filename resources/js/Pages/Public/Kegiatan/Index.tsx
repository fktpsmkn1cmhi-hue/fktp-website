import React, { useState, useEffect, FormEvent } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import ActivityCard from '@/Components/ActivityCard';
import SaturdayCalendarWidget from '@/Components/SaturdayCalendarWidget';
import UpcomingAgendaWidget from '@/Components/Sidebar/UpcomingAgendaWidget';
import PopularTopicsWidget from '@/Components/Sidebar/PopularTopicsWidget';
import StatsHighlightWidget from '@/Components/Sidebar/StatsHighlightWidget';
import JoinCommunityCtaWidget from '@/Components/Sidebar/JoinCommunityCtaWidget';
import { CalendarX, ChevronRight, Clock, GitCommitHorizontal, Home, MapPin, Search, X } from '@/Components/Icons';
import { Kegiatan, KategoriKegiatan, PaginatedData } from '@/types';

interface Props {
    kegiatanList: PaginatedData<Kegiatan>;
    kategoriList: KategoriKegiatan[];
    activeMenu: string;
    pageTitle: string;
    pageDesc: string;
    filters?: { search?: string };
}

export default function Index({ kegiatanList, activeMenu, pageTitle, pageDesc, filters }: Props) {
    const [searchQuery, setSearchQuery] = useState(filters?.search || '');

    useEffect(() => {
        const trimmed = searchQuery.trim();
        const current = (filters?.search || '').trim();
        if (trimmed === current) return;
        const timer = window.setTimeout(() => {
            router.get(
                route(`kegiatan.${activeMenu === 'semua' ? 'index' : activeMenu}`),
                trimmed ? { search: trimmed } : {},
                { preserveState: true, preserveScroll: true, replace: true },
            );
        }, 300);
        return () => window.clearTimeout(timer);
    }, [searchQuery, activeMenu]);

    const handleSearch = (e: FormEvent) => {
        e.preventDefault();
        router.get(
            route(`kegiatan.${activeMenu === 'semua' ? 'index' : activeMenu}`),
            { search: searchQuery },
            { preserveState: true, preserveScroll: true }
        );
    };

    const submenus = [
        { key: 'semua', label: 'Semua Kegiatan', routeName: 'kegiatan.index' },
        { key: 'kumpul-rutin', label: 'Kumpul Rutin', routeName: 'kegiatan.kumpul-rutin' },
        { key: 'event-khusus', label: 'Event Khusus', routeName: 'kegiatan.event-khusus' },
        { key: 'dokumentasi', label: 'Dokumentasi Kegiatan', routeName: 'kegiatan.dokumentasi' },
    ];

    function formatShortStamp(dateStr: string) {
        try {
            const d = new Date(dateStr);
            return d.toISOString().slice(0, 10);
        } catch {
            return dateStr;
        }
    }

    return (
        <PublicLayout>
            <Head title={pageTitle} />

            {/* Header */}
            <section className="bg-[var(--surface)] border-b border-[var(--border)] py-12 lg:py-16">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <nav
                        className="flex items-center gap-2 mb-8 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)]"
                        aria-label="Breadcrumb"
                    >
                        <Link href={route('home')} className="inline-flex items-center gap-1.5 hover:text-[var(--btn-primary)] transition-colors">
                            <Home size={13} />
                            <span>Beranda</span>
                        </Link>
                        <ChevronRight size={13} />
                        <span className="text-[var(--text)] font-semibold">Kegiatan</span>
                    </nav>

                    <div className="max-w-3xl space-y-4">
                        <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)]">
                            LOG AKTIVITAS &amp; AGENDA RESMI
                        </div>
                        <h1 className="font-serif text-[40px] sm:text-[54px] font-semibold text-[var(--text)] leading-[1.06]">
                            {pageTitle}
                        </h1>
                        <p className="text-[17px] text-[var(--text-secondary)] leading-[1.7] max-w-2xl">
                            {pageDesc}
                        </p>
                    </div>
                </div>
            </section>

            {/* Main Workspace */}
            <section className="py-12 lg:py-16 bg-[var(--bg)]">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                        <div className="lg:col-span-8 min-w-0">
                            {/* Submenu & Search */}
                            <div className="flex flex-col xl:flex-row gap-4 justify-between items-start xl:items-center mb-10 pb-6 border-b border-[var(--border)]">
                                <div className="flex flex-wrap gap-2">
                                    {submenus.map((menu) => {
                                        const isActive = activeMenu === menu.key;
                                        return (
                                            <Link
                                                key={menu.key}
                                                href={route(menu.routeName)}
                                                className={`px-3.5 py-2 rounded-[4px] border font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
                                                    isActive
                                                        ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)] font-semibold'
                                                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--btn-primary)] hover:text-[var(--text)]'
                                                }`}
                                            >
                                                {menu.label}
                                            </Link>
                                        );
                                    })}
                                </div>

                                <form onSubmit={handleSearch} className="w-full xl:w-auto relative">
                                    <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                                    <input
                                        type="text"
                                        placeholder="Cari kegiatan..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="w-full xl:w-64 pl-9 pr-8 py-2 bg-[var(--surface)] rounded-[4px] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--btn-primary)]"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setSearchQuery('');
                                                router.get(
                                                    route(`kegiatan.${activeMenu === 'semua' ? 'index' : activeMenu}`),
                                                    {},
                                                    { preserveState: true, preserveScroll: true }
                                                );
                                            }}
                                            aria-label="Hapus pencarian"
                                            className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-[var(--text-secondary)] hover:text-[var(--text)]"
                                        >
                                            <X size={15} />
                                        </button>
                                    )}
                                </form>
                            </div>

                            {(activeMenu === 'kumpul-rutin' || activeMenu === 'semua') && (
                                <SaturdayCalendarWidget />
                            )}

                            {kegiatanList.data.length > 0 ? (
                                <div className="space-y-10">
                                    {/* Commit-Log Timeline Agenda Strip */}
                                    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-6">
                                        <div className="flex items-center justify-between pb-4 mb-6 border-b border-[var(--border)]">
                                            <div className="flex items-center gap-2">
                                                <GitCommitHorizontal size={17} className="text-[var(--accent)]" />
                                                <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                                    Timeline Log Kegiatan
                                                </h2>
                                            </div>
                                            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                                                {kegiatanList.data.length} Entri
                                            </span>
                                        </div>

                                        <div className="relative pl-6 border-l border-[var(--border)] space-y-6">
                                            {kegiatanList.data.map((keg) => (
                                                <div key={`log-${keg.id}`} className="relative">
                                                    <span
                                                        aria-hidden="true"
                                                        className={`absolute -left-[29px] top-1.5 w-2.5 h-2.5 rounded-[2px] border ${
                                                            keg.status === 'berjalan'
                                                                ? 'bg-[var(--accent)] border-[var(--accent)]'
                                                                : keg.status === 'selesai'
                                                                ? 'bg-[var(--surface-alt)] border-[var(--text-secondary)]'
                                                                : 'bg-[var(--surface)] border-[var(--btn-primary)]'
                                                        }`}
                                                    />
                                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.1em]">
                                                        <span className="text-[var(--accent)] font-semibold">
                                                            commit #{String(keg.id).padStart(3, '0')}
                                                        </span>
                                                        <span className="text-[var(--text-secondary)]">
                                                            {formatShortStamp(keg.tanggal_mulai)}
                                                        </span>
                                                        <span className="px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] text-[10px]">
                                                            {keg.kategori?.nama ?? 'KEGIATAN'}
                                                        </span>
                                                    </div>
                                                    <h3 className="font-serif text-2xl font-semibold text-[var(--text)] mt-1">
                                                        {keg.nama_kegiatan}
                                                    </h3>
                                                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1 mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <Clock size={12} className="text-[var(--btn-primary)]" />
                                                            {keg.waktu_mulai?.substring(0, 5) || '--:--'} -{' '}
                                                            {keg.waktu_selesai?.substring(0, 5) || '--:--'} WIB
                                                        </span>
                                                        <span className="inline-flex items-center gap-1.5">
                                                            <MapPin size={12} className="text-[var(--btn-primary)]" />
                                                            {keg.lokasi}
                                                        </span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>

                                    {/* Detailed Activity Cards */}
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        {kegiatanList.data.map((kegiatan) => (
                                            <ActivityCard key={kegiatan.id} kegiatan={kegiatan} />
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center py-20 bg-[var(--surface)] rounded-[4px] border border-[var(--border)] text-center px-6 mb-12">
                                    <div className="w-14 h-14 bg-[var(--surface-alt)] border border-[var(--border)] text-[var(--btn-primary)] rounded-[4px] flex items-center justify-center mb-5">
                                        <CalendarX size={26} />
                                    </div>
                                    <h3 className="font-serif text-2xl font-semibold text-[var(--text)] mb-2">
                                        Tidak Ada Kegiatan
                                    </h3>
                                    <p className="text-[var(--text-secondary)] text-base max-w-md">
                                        {searchQuery
                                            ? `Tidak ada kegiatan yang cocok dengan pencarian "${searchQuery}".`
                                            : 'Belum ada kegiatan yang diterbitkan untuk kategori ini saat ini.'}
                                    </p>
                                </div>
                            )}

                            {/* Pagination */}
                            {kegiatanList.last_page > 1 && (
                                <div className="flex flex-wrap justify-center items-center gap-1.5 mt-10">
                                    {kegiatanList.links.map((link, i) => {
                                        if (link.url === null) {
                                            return (
                                                <span
                                                    key={i}
                                                    className="px-3.5 py-2 font-mono text-xs text-[var(--text-secondary)] rounded-[4px] bg-[var(--surface)] border border-[var(--border)] opacity-40 cursor-not-allowed"
                                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                                />
                                            );
                                        }

                                        return (
                                            <Link
                                                key={i}
                                                href={link.url}
                                                className={`px-3.5 py-2 font-mono text-xs rounded-[4px] border transition-colors ${
                                                    link.active
                                                        ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)] font-semibold'
                                                        : 'bg-[var(--surface)] hover:border-[var(--btn-primary)] text-[var(--text)] border-[var(--border)]'
                                                }`}
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        {/* Sticky Sidebar */}
                        <aside className="lg:col-span-4 space-y-6 w-full lg:sticky lg:top-8">
                            <UpcomingAgendaWidget events={kegiatanList.data.slice(0, 3)} />
                            <PopularTopicsWidget />
                            <StatsHighlightWidget />
                            <JoinCommunityCtaWidget />
                        </aside>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
