import { useEffect, useMemo, useRef, useState } from 'react';
import { router } from '@inertiajs/react';
import { ArrowRight, Calendar, Newspaper, Search, Users, X } from '@/Components/Icons';

interface SearchResults {
    anggota: {
        id: number;
        name: string;
        avatar_url?: string | null;
        jabatan: string;
        divisi?: string | null;
        angkatan: string;
        url: string;
    }[];
    berita: {
        id: number;
        judul: string;
        kategori: string;
        url: string;
    }[];
    kegiatan: {
        id: number;
        nama_kegiatan: string;
        kategori: string;
        lokasi?: string | null;
        tanggal?: string | null;
        url: string;
    }[];
}

interface QuickSearchModalProps {
    open: boolean;
    onClose: () => void;
}

export default function QuickSearchModal({ open, onClose }: QuickSearchModalProps) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState<SearchResults>({ anggota: [], berita: [], kegiatan: [] });
    const [loading, setLoading] = useState(false);
    const [activeIndex, setActiveIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);

    const flatItems = useMemo(() => {
        const list: { key: string; group: string; title: string; subtitle: string; url: string }[] = [];
        results.anggota.forEach((a) =>
            list.push({
                key: `a-${a.id}`,
                group: 'Anggota',
                title: a.name,
                subtitle: `${a.jabatan}${a.divisi ? ` • ${a.divisi}` : ''} • ${a.angkatan}`,
                url: a.url,
            }),
        );
        results.berita.forEach((b) =>
            list.push({
                key: `b-${b.id}`,
                group: 'Berita',
                title: b.judul,
                subtitle: b.kategori,
                url: b.url,
            }),
        );
        results.kegiatan.forEach((k) =>
            list.push({
                key: `k-${k.id}`,
                group: 'Kegiatan',
                title: k.nama_kegiatan,
                subtitle: `${k.kategori}${k.lokasi ? ` • ${k.lokasi}` : ''}`,
                url: k.url,
            }),
        );
        return list;
    }, [results]);

    useEffect(() => {
        if (!open) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        setTimeout(() => inputRef.current?.focus(), 40);
        return () => {
            document.body.style.overflow = prev;
        };
    }, [open]);

    useEffect(() => {
        if (!open) return;
        const trimmed = query.trim();
        if (trimmed.length < 2) {
            setResults({ anggota: [], berita: [], kegiatan: [] });
            setLoading(false);
            setActiveIndex(0);
            return;
        }

        const controller = new AbortController();
        const timer = window.setTimeout(async () => {
            setLoading(true);
            try {
                const res = await fetch(`/api/pencarian-cepat?q=${encodeURIComponent(trimmed)}`, {
                    headers: { Accept: 'application/json' },
                    signal: controller.signal,
                });
                if (res.ok) {
                    const json = (await res.json()) as SearchResults;
                    setResults(json);
                    setActiveIndex(0);
                }
            } catch {
                // Aborted or network error
            } finally {
                setLoading(false);
            }
        }, 220);

        return () => {
            window.clearTimeout(timer);
            controller.abort();
        };
    }, [query, open]);

    useEffect(() => {
        if (!open) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
            } else if (e.key === 'ArrowDown' && flatItems.length > 0) {
                e.preventDefault();
                setActiveIndex((prev) => (prev + 1) % flatItems.length);
            } else if (e.key === 'ArrowUp' && flatItems.length > 0) {
                e.preventDefault();
                setActiveIndex((prev) => (prev - 1 + flatItems.length) % flatItems.length);
            } else if (e.key === 'Enter' && flatItems[activeIndex]) {
                e.preventDefault();
                const target = flatItems[activeIndex].url;
                onClose();
                router.visit(target);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [open, flatItems, activeIndex, onClose]);

    if (!open) return null;

    const goTo = (url: string) => {
        onClose();
        router.visit(url);
    };

    const quickLinks = [
        { label: 'Katalog Anggota', url: '/anggota' },
        { label: 'Berita & Prestasi', url: '/berita' },
        { label: 'Kumpul Rutin Sabtu', url: '/kegiatan/kumpul-rutin' },
        { label: 'Pendaftaran Anggota', url: '/pendaftaran' },
    ];

    return (
        <div
            className="fixed inset-0 z-[9998] bg-[#0A1128]/70 backdrop-blur-xs flex items-start justify-center p-4 pt-16 sm:pt-24"
            onClick={onClose}
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian Cepat FKTP"
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="modal-enter w-full max-w-2xl bg-[var(--surface)] border border-[var(--border)] rounded-[6px] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
            >
                <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[var(--border)] bg-[var(--surface)]">
                    <Search size={18} className="text-[var(--btn-primary)] shrink-0" />
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        placeholder="Cari anggota, keahlian, berita, atau kegiatan..."
                        aria-label="Kata kunci pencarian cepat"
                        className="flex-1 bg-transparent border-0 text-sm sm:text-base text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:ring-0 focus:outline-none"
                    />
                    {query && (
                        <button
                            type="button"
                            onClick={() => setQuery('')}
                            aria-label="Bersihkan pencarian"
                            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)]"
                        >
                            <X size={15} />
                        </button>
                    )}
                    <button
                        type="button"
                        onClick={onClose}
                        className="px-2 py-1 rounded-[4px] border border-[var(--border)] text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] hover:text-[var(--text)]"
                    >
                        ESC
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-3 sm:p-4 space-y-4">
                    {query.trim().length < 2 ? (
                        <div className="space-y-3 py-2">
                            <p className="px-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                Pintasan Cepat
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                {quickLinks.map((qLink) => (
                                    <button
                                        key={qLink.url}
                                        type="button"
                                        onClick={() => goTo(qLink.url)}
                                        className="flex items-center justify-between px-3.5 py-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--btn-primary)] text-left text-xs font-semibold text-[var(--text)] transition-colors"
                                    >
                                        <span>{qLink.label}</span>
                                        <ArrowRight size={13} className="text-[var(--text-secondary)]" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : loading ? (
                        <div className="space-y-2 py-3">
                            {[1, 2, 3].map((n) => (
                                <div key={n} className="h-12 rounded-[4px] bg-[var(--surface-alt)] animate-pulse" />
                            ))}
                        </div>
                    ) : flatItems.length === 0 ? (
                        <div className="py-10 text-center text-sm text-[var(--text-secondary)]">
                            Tidak ditemukan hasil untuk <strong className="text-[var(--text)]">"{query}"</strong>.
                        </div>
                    ) : (
                        <div className="space-y-1">
                            {flatItems.map((item, idx) => {
                                const isActive = idx === activeIndex;
                                const Icon =
                                    item.group === 'Anggota'
                                        ? Users
                                        : item.group === 'Berita'
                                          ? Newspaper
                                          : Calendar;
                                return (
                                    <button
                                        key={item.key}
                                        type="button"
                                        onMouseEnter={() => setActiveIndex(idx)}
                                        onClick={() => goTo(item.url)}
                                        className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[4px] text-left transition-colors ${
                                            isActive
                                                ? 'bg-[var(--surface-alt)] border border-[var(--btn-primary)]'
                                                : 'border border-transparent hover:bg-[var(--bg)]'
                                        }`}
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <span className="w-8 h-8 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] flex items-center justify-center text-[var(--btn-primary)] shrink-0">
                                                <Icon size={15} />
                                            </span>
                                            <div className="min-w-0">
                                                <div className="text-sm font-semibold text-[var(--text)] truncate">
                                                    {item.title}
                                                </div>
                                                <div className="text-xs text-[var(--text-secondary)] truncate">
                                                    {item.subtitle}
                                                </div>
                                            </div>
                                        </div>
                                        <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] shrink-0">
                                            {item.group}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>Gunakan ↑ ↓ untuk memilih, Enter untuk membuka</span>
                    <span className="hidden sm:inline">Ctrl+K / ⌘K</span>
                </div>
            </div>
        </div>
    );
}
