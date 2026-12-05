import { useState } from 'react';
import { Head, Link } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import UpcomingAgendaWidget from '@/Components/Sidebar/UpcomingAgendaWidget';
import StatsHighlightWidget from '@/Components/Sidebar/StatsHighlightWidget';
import JoinCommunityCtaWidget from '@/Components/Sidebar/JoinCommunityCtaWidget';
import { Calendar, Camera, ChevronRight, Home, ImageIcon, Video } from '@/Components/Icons';

interface KategoriKegiatan {
    id: number;
    nama: string;
    slug: string;
    deskripsi?: string | null;
    kegiatan_count?: number;
}

interface Kegiatan {
    id: number;
    nama_kegiatan?: string;
    judul?: string;
    slug: string;
    kategori?: KategoriKegiatan;
}

interface DokumentasiKegiatan {
    id: number;
    kegiatan_id: number;
    judul: string;
    caption?: string | null;
    deskripsi?: string | null;
    tipe: string;
    file_path?: string | null;
    url?: string | null;
    thumbnail_url?: string | null;
    created_at: string;
    kegiatan?: Kegiatan;
}

interface PaginatedData<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
}

interface Props {
    dokumentasiList: PaginatedData<DokumentasiKegiatan>;
    kategoriList?: KategoriKegiatan[];
}

export default function Dokumentasi({ dokumentasiList, kategoriList = [] }: Props) {
    const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

    const formatDate = (dateString: string) => {
        try {
            const date = new Date(dateString);
            return new Intl.DateTimeFormat('id-ID', {
                day: '2-digit',
                month: 'short',
                year: 'numeric',
            }).format(date);
        } catch {
            return dateString;
        }
    };

    const filteredItems = selectedCategory
        ? dokumentasiList.data.filter((item) => item.kegiatan?.kategori?.slug === selectedCategory)
        : dokumentasiList.data;

    // Non-uniform editorial gallery geometry (galeri berukuran tidak seragam)
    const getGallerySpanClass = (idx: number) => {
        const pattern = idx % 5;
        if (pattern === 0) return 'md:col-span-2 aspect-[16/9]';
        if (pattern === 1) return 'md:col-span-1 aspect-[3/4]';
        if (pattern === 2) return 'md:col-span-1 aspect-square';
        if (pattern === 3) return 'md:col-span-1 aspect-[4/3]';
        return 'md:col-span-2 aspect-[21/10]';
    };

    return (
        <PublicLayout>
            <Head title="Dokumentasi Kegiatan" />

            {/* Header */}
            <section className="bg-[var(--surface)] border-b border-[var(--border)] py-12 lg:py-16">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <nav
                        aria-label="Breadcrumb"
                        className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--text-secondary)] mb-8"
                    >
                        <Link href={route('home')} className="hover:text-[var(--btn-primary)] transition-colors inline-flex items-center gap-1.5">
                            <Home size={13} />
                            <span>Beranda</span>
                        </Link>
                        <ChevronRight size={13} />
                        <Link href={route('kegiatan.index')} className="hover:text-[var(--btn-primary)] transition-colors">
                            Kegiatan
                        </Link>
                        <ChevronRight size={13} />
                        <span className="text-[var(--text)] font-semibold">Dokumentasi</span>
                    </nav>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
                        <div className="lg:col-span-8">
                            <div className="font-mono text-[11px] uppercase tracking-[0.12em] text-[var(--accent)] mb-2">
                                ARSIP VISUAL &amp; LIPUTAN
                            </div>
                            <h1 className="font-serif text-[40px] sm:text-[54px] font-semibold text-[var(--text)] leading-[1.06]">
                                Galeri Dokumentasi
                            </h1>
                        </div>
                        <div className="lg:col-span-4">
                            <p className="text-[16px] text-[var(--text-secondary)] leading-[1.7]">
                                Kumpulan momen terbaik dari setiap kegiatan dan program yang diselenggarakan oleh Forum Kancah Teknologi Pembangunan Bandung.
                            </p>
                        </div>
                    </div>
                </div>
            </section>

            {/* Main Content */}
            <section className="py-12 lg:py-16 bg-[var(--bg)]">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
                        {/* Gallery Area (8 cols) */}
                        <div className="lg:col-span-8">
                            {kategoriList.length > 0 && (
                                <div className="flex flex-wrap gap-2 mb-8 pb-6 border-b border-[var(--border)]">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedCategory(null)}
                                        className={`px-3.5 py-2 rounded-[4px] border font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
                                            selectedCategory === null
                                                ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)] font-semibold'
                                                : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--btn-primary)]'
                                        }`}
                                    >
                                        Semua
                                    </button>
                                    {kategoriList.map((kategori) => (
                                        <button
                                            key={kategori.id}
                                            type="button"
                                            onClick={() => setSelectedCategory(kategori.slug)}
                                            className={`px-3.5 py-2 rounded-[4px] border font-mono text-[11px] uppercase tracking-[0.1em] transition-colors ${
                                                selectedCategory === kategori.slug
                                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)] font-semibold'
                                                    : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--btn-primary)]'
                                            }`}
                                        >
                                            {kategori.nama}
                                        </button>
                                    ))}
                                </div>
                            )}

                            {/* Non-Uniform Asymmetric Editorial Gallery */}
                            {filteredItems.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-3 grid-flow-dense gap-5 items-start">
                                    {filteredItems.map((item, idx) => {
                                        const mediaSrc =
                                            item.file_path ||
                                            item.thumbnail_url ||
                                            item.url ||
                                            'https://placehold.co/800x600/1E3A8A/ffffff?text=FKTP+Dokumentasi';
                                        const eventName =
                                            item.kegiatan?.nama_kegiatan || item.kegiatan?.judul;

                                        return (
                                            <figure
                                                key={item.id}
                                                className={`editorial-card overflow-hidden flex flex-col ${
                                                    idx % 5 === 0 || idx % 5 === 4 ? 'md:col-span-2' : 'md:col-span-1'
                                                }`}
                                            >
                                                <div
                                                    className={`relative overflow-hidden border-b border-[var(--border)] bg-[var(--surface-alt)] ${getGallerySpanClass(idx)
                                                        .replace('md:col-span-2 ', '')
                                                        .replace('md:col-span-1 ', '')}`}
                                                >
                                                    <img
                                                        src={mediaSrc}
                                                        alt={item.judul}
                                                        className="w-full h-full object-cover transition-transform duration-300 hover:scale-[1.03]"
                                                    />
                                                    <span className="absolute top-3 right-3 px-2.5 py-1 rounded-[4px] bg-[#0A1128] text-white border border-[#1F2B52] font-mono text-[10px] uppercase tracking-[0.12em] inline-flex items-center gap-1.5">
                                                        {item.tipe === 'video' ? <Video size={12} /> : <Camera size={12} />}
                                                        <span>{item.tipe === 'video' ? 'Video' : 'Foto'}</span>
                                                    </span>
                                                </div>
                                                <figcaption className="p-4 space-y-1.5 bg-[var(--surface)]">
                                                    <div className="flex items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                                                        <span className="inline-flex items-center gap-1 text-[var(--accent)]">
                                                            <Calendar size={11} />
                                                            {formatDate(item.created_at)}
                                                        </span>
                                                        <span>DOC-{String(item.id).padStart(3, '0')}</span>
                                                    </div>
                                                    <h3 className="font-serif text-xl font-semibold text-[var(--text)] leading-snug line-clamp-2">
                                                        {item.judul}
                                                    </h3>
                                                    {eventName && (
                                                        <p className="text-xs text-[var(--text-secondary)] truncate">
                                                            {eventName}
                                                        </p>
                                                    )}
                                                </figcaption>
                                            </figure>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-center py-20 bg-[var(--surface)] rounded-[4px] border border-[var(--border)] px-6">
                                    <div className="w-12 h-12 bg-[var(--surface-alt)] border border-[var(--border)] text-[var(--btn-primary)] rounded-[4px] flex items-center justify-center mx-auto mb-4">
                                        <ImageIcon size={22} />
                                    </div>
                                    <h3 className="font-serif text-2xl font-semibold text-[var(--text)] mb-2">
                                        Belum Ada Dokumentasi
                                    </h3>
                                    <p className="text-sm text-[var(--text-secondary)]">
                                        {selectedCategory
                                            ? 'Belum ada dokumentasi untuk kategori ini.'
                                            : 'Galeri dokumentasi saat ini masih kosong.'}
                                    </p>
                                </div>
                            )}

                            {/* Pagination */}
                            {dokumentasiList.last_page > 1 && (
                                <div className="mt-10 flex flex-wrap justify-center gap-1.5">
                                    {dokumentasiList.links.map((link, i) => (
                                        <Link
                                            key={i}
                                            href={link.url || '#'}
                                            className={`px-3.5 py-2 rounded-[4px] border font-mono text-xs transition-colors ${
                                                link.active
                                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)] font-semibold'
                                                    : link.url
                                                    ? 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:border-[var(--btn-primary)]'
                                                    : 'bg-[var(--bg)] text-[var(--text-secondary)] border-[var(--border)] opacity-40 cursor-not-allowed'
                                            }`}
                                            dangerouslySetInnerHTML={{ __html: link.label }}
                                        />
                                    ))}
                                </div>
                            )}
                        </div>

                        {/* Sidebar (4 cols) */}
                        <aside className="lg:col-span-4 space-y-6 w-full lg:sticky lg:top-8">
                            <UpcomingAgendaWidget />
                            <StatsHighlightWidget />
                            <JoinCommunityCtaWidget />
                        </aside>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
