import { useState, useEffect, useRef } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { PageProps } from '@/types';
import ThemeToggle from '@/Components/ThemeToggle';
import { ChevronDown, LogIn, Menu, X, ArrowUpRight } from '@/Components/Icons';

export default function Navbar() {
    const { url, props } = usePage<PageProps>();
    const user = props.auth?.user;

    const isBeranda = url === '/' || url === '';
    const isTentang = url.startsWith('/tentang');
    const isBerita = url.startsWith('/berita');
    const isKegiatan = url.startsWith('/kegiatan');
    const isPendaftaran = url.startsWith('/pendaftaran');
    const isKontak = url.startsWith('/kontak');

    const [kegiatanOpen, setKegiatanOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const kegiatanRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        setMobileMenuOpen(false);
        setKegiatanOpen(false);
    }, [url]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (kegiatanRef.current && !kegiatanRef.current.contains(event.target as Node)) {
                setKegiatanOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    useEffect(() => {
        if (!mobileMenuOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') {
                setMobileMenuOpen(false);
            }
        };
        document.body.style.overflow = 'hidden';
        window.addEventListener('keydown', onKeyDown);
        return () => {
            document.body.style.overflow = '';
            window.removeEventListener('keydown', onKeyDown);
        };
    }, [mobileMenuOpen]);

    const kegiatanItems = [
        { label: 'Semua Kegiatan', path: '/kegiatan', desc: 'Ringkasan seluruh aktivitas' },
        { label: 'Kumpul Rutin', path: '/kegiatan/kumpul-rutin', desc: 'Setiap Sabtu & jadwal fleksibel' },
        { label: 'Event Khusus', path: '/kegiatan/event-khusus', desc: 'Kompetisi, kemah & pameran' },
        { label: 'Dokumentasi', path: '/kegiatan/dokumentasi', desc: 'Arsip foto & video kegiatan' },
    ];

    const linkClass = (active: boolean) =>
        `px-3.5 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.08em] transition-colors duration-200 ${
            active
                ? 'bg-[var(--surface-alt)] text-[var(--btn-primary)] border border-[var(--border)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text)] border border-transparent'
        }`;

    return (
        <>
            {/* STICKY TOP HEADER (Desktop & Mobile) */}
            <header className="sticky top-0 z-40 w-full bg-[var(--surface)] border-b border-[var(--border)]">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 h-16 lg:h-[72px] flex items-center justify-between gap-4">
                    {/* Brand Logo */}
                    <Link href="/" className="flex items-center gap-3 shrink-0 group">
                        <img
                            src="/images/logo-fktp.jpg"
                            alt="Logo FKTP SMKN 1 Cimahi"
                            className="h-12 w-auto max-w-[96px] object-contain rounded-[4px] bg-white px-1.5 py-0.5 border border-[var(--border)]"
                        />
                        <div className="min-w-0">
                            <span className="font-serif text-[22px] font-semibold leading-none tracking-tight text-[var(--text)] block">
                                FKTP
                            </span>
                            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] block mt-0.5">
                                SMKN 1 Cimahi
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Horizontal Navigation */}
                    <nav aria-label="Menu Utama" className="hidden lg:flex items-center gap-1">
                        <Link href="/" className={linkClass(isBeranda)}>
                            Beranda
                        </Link>
                        <Link href="/tentang" className={linkClass(isTentang)}>
                            Tentang
                        </Link>
                        <Link href="/berita" className={linkClass(isBerita)}>
                            Berita
                        </Link>

                        {/* Dropdown Kegiatan */}
                        <div className="relative" ref={kegiatanRef}>
                            <button
                                type="button"
                                onClick={() => setKegiatanOpen(!kegiatanOpen)}
                                aria-expanded={kegiatanOpen}
                                aria-haspopup="menu"
                                className={`${linkClass(isKegiatan)} inline-flex items-center gap-1.5`}
                            >
                                <span>Kegiatan</span>
                                <ChevronDown
                                    size={14}
                                    className={`transition-transform duration-200 ${kegiatanOpen ? 'rotate-180' : ''}`}
                                />
                            </button>

                            {kegiatanOpen && (
                                <div
                                    role="menu"
                                    className="absolute top-full left-0 mt-2 w-64 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] shadow-md p-2 z-50"
                                >
                                    {kegiatanItems.map((item) => {
                                        const subActive = url === item.path;
                                        return (
                                            <Link
                                                key={item.path}
                                                href={item.path}
                                                role="menuitem"
                                                onClick={() => setKegiatanOpen(false)}
                                                className={`block px-3 py-2.5 rounded-[4px] transition-colors ${
                                                    subActive
                                                        ? 'bg-[var(--surface-alt)] text-[var(--btn-primary)] font-semibold'
                                                        : 'text-[var(--text)] hover:bg-[var(--surface-alt)]'
                                                }`}
                                            >
                                                <div className="text-xs font-semibold uppercase tracking-[0.06em]">
                                                    {item.label}
                                                </div>
                                                <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                                                    {item.desc}
                                                </div>
                                            </Link>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <Link href="/pendaftaran" className={linkClass(isPendaftaran)}>
                            Pendaftaran
                        </Link>
                        <Link href="/kontak" className={linkClass(isKontak)}>
                            Kontak
                        </Link>
                    </nav>

                    {/* Right Utility Actions */}
                    <div className="flex items-center gap-2.5">
                        <ThemeToggle variant="icon" />

                        {user ? (
                            <Link
                                href="/dashboard"
                                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] hover:border-[var(--btn-primary)] transition-colors"
                            >
                                <span className="text-xs font-semibold text-[var(--text)] max-w-[120px] truncate">
                                    {user.name}
                                </span>
                                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                    {user.role}
                                </span>
                                <ArrowUpRight size={14} className="text-[var(--text-secondary)]" />
                            </Link>
                        ) : (
                            <Link
                                href="/login"
                                className="editorial-btn-primary hidden sm:inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em]"
                            >
                                <span>Masuk</span>
                                <LogIn size={14} />
                            </Link>
                        )}

                        {/* Mobile Menu Trigger */}
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            className="lg:hidden h-9 px-3 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em]"
                            aria-label="Buka Menu Navigasi"
                            aria-expanded={mobileMenuOpen}
                        >
                            <Menu size={16} />
                            <span>Menu</span>
                        </button>
                    </div>
                </div>
            </header>

            {/* MOBILE FULL-SCREEN OVERLAY MENU */}
            {mobileMenuOpen && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Menu Navigasi Layar Penuh"
                    className="lg:hidden fixed inset-0 z-50 bg-[#0A1128] text-white flex flex-col justify-between p-6 sm:p-10 overflow-y-auto"
                >
                    <div className="flex items-center justify-between pb-6 border-b border-[#1F2B52]">
                        <div>
                            <div className="font-serif text-2xl font-semibold text-white">FKTP</div>
                            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#98A4C4]">
                                SMKN 1 Cimahi
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={() => setMobileMenuOpen(false)}
                            className="w-10 h-10 rounded-[4px] border border-[#1F2B52] text-white hover:border-[#39FF88] hover:text-[#39FF88] flex items-center justify-center transition-colors"
                            aria-label="Tutup Menu"
                        >
                            <X size={20} />
                        </button>
                    </div>

                    <nav className="my-8 space-y-4" aria-label="Menu Layar Penuh">
                        {[
                            { label: 'Beranda', href: '/', active: isBeranda },
                            { label: 'Tentang', href: '/tentang', active: isTentang },
                            { label: 'Berita', href: '/berita', active: isBerita },
                        ].map((item) => (
                            <Link
                                key={item.href}
                                href={item.href}
                                onClick={() => setMobileMenuOpen(false)}
                                className="block py-2 border-b border-[#1F2B52]/70"
                            >
                                <span
                                    className={`font-serif text-3xl sm:text-4xl font-medium transition-colors ${
                                        item.active ? 'text-[#39FF88]' : 'text-white hover:text-[#39FF88]'
                                    }`}
                                >
                                    {item.label}
                                </span>
                            </Link>
                        ))}

                        <div className="py-2 border-b border-[#1F2B52]/70">
                            <div
                                className={`font-serif text-3xl sm:text-4xl font-medium mb-3 ${
                                    isKegiatan ? 'text-[#39FF88]' : 'text-white'
                                }`}
                            >
                                Kegiatan
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {kegiatanItems.map((sub) => (
                                    <Link
                                        key={sub.path}
                                        href={sub.path}
                                        onClick={() => setMobileMenuOpen(false)}
                                        className={`px-3 py-2 rounded-[4px] border text-xs font-semibold uppercase tracking-[0.08em] ${
                                            url === sub.path
                                                ? 'border-[#39FF88] text-[#39FF88]'
                                                : 'border-[#1F2B52] text-[#98A4C4] hover:text-white'
                                        }`}
                                    >
                                        {sub.label}
                                    </Link>
                                ))}
                            </div>
                        </div>

                        <Link
                            href="/pendaftaran"
                            onClick={() => setMobileMenuOpen(false)}
                            className="block py-2 border-b border-[#1F2B52]/70"
                        >
                            <span
                                className={`font-serif text-3xl sm:text-4xl font-medium transition-colors ${
                                    isPendaftaran ? 'text-[#39FF88]' : 'text-white hover:text-[#39FF88]'
                                }`}
                            >
                                Pendaftaran Anggota
                            </span>
                        </Link>

                        <Link
                            href="/kontak"
                            onClick={() => setMobileMenuOpen(false)}
                            className="block py-2 border-b border-[#1F2B52]/70"
                        >
                            <span
                                className={`font-serif text-3xl sm:text-4xl font-medium transition-colors ${
                                    isKontak ? 'text-[#39FF88]' : 'text-white hover:text-[#39FF88]'
                                }`}
                            >
                                Kontak
                            </span>
                        </Link>
                    </nav>

                    <div className="pt-6 border-t border-[#1F2B52] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
                        <ThemeToggle variant="sidebar" className="sm:max-w-[220px]" />

                        {user ? (
                            <Link
                                href="/dashboard"
                                onClick={() => setMobileMenuOpen(false)}
                                className="px-5 py-3 rounded-[4px] bg-[#39FF88] text-[#070D1F] text-xs uppercase tracking-[0.08em] font-semibold flex items-center justify-center gap-2"
                            >
                                <span>Buka Dashboard ({user.role})</span>
                                <ArrowUpRight size={16} />
                            </Link>
                        ) : (
                            <Link
                                href="/login"
                                onClick={() => setMobileMenuOpen(false)}
                                className="px-5 py-3 rounded-[4px] bg-[#39FF88] text-[#070D1F] text-xs uppercase tracking-[0.08em] font-semibold flex items-center justify-center gap-2"
                            >
                                <LogIn size={16} />
                                <span>Masuk</span>
                            </Link>
                        )}
                    </div>
                </div>
            )}
        </>
    );
}
