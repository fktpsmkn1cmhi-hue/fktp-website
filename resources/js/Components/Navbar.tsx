import { useState, useEffect, useRef, useCallback } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { PageProps } from '@/types';
import ThemeToggle from '@/Components/ThemeToggle';
import QuickSearchModal from '@/Components/QuickSearchModal';
import { ChevronDown, LogIn, Menu, Search, X, ArrowUpRight } from '@/Components/Icons';

export default function Navbar() {
    const { url, props } = usePage<PageProps>();
    const user = props.auth?.user;

    const isBeranda = url === '/' || url === '';
    const isTentang = url.startsWith('/tentang');
    const isAnggota = url.startsWith('/anggota');
    const isMentor = url === '/mentor';
    const isBerita = url.startsWith('/berita');
    const isKegiatan = url.startsWith('/kegiatan');
    const isPendaftaran = url.startsWith('/pendaftaran');
    const isKontak = url.startsWith('/kontak');

    const [kegiatanOpen, setKegiatanOpen] = useState(false);
    const [userMenuOpen, setUserMenuOpen] = useState(false);
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [searchOpen, setSearchOpen] = useState(false);
    const [scrolled, setScrolled] = useState(false);

    const kegiatanRef = useRef<HTMLDivElement>(null);
    const userMenuRef = useRef<HTMLDivElement>(null);
    const navRef = useRef<HTMLElement>(null);
    const itemRefs = useRef<Record<string, HTMLElement | null>>({});
    const [indicator, setIndicator] = useState<{ left: number; width: number; opacity: number }>({
        left: 0,
        width: 0,
        opacity: 0,
    });

    const activeKey = isBeranda
        ? 'beranda'
        : isTentang
          ? 'tentang'
          : isAnggota
            ? 'anggota'
            : isMentor
              ? 'mentor'
              : isBerita
                ? 'berita'
                : isKegiatan
                  ? 'kegiatan'
                  : isPendaftaran
                    ? 'pendaftaran'
                    : isKontak
                      ? 'kontak'
                      : '';

    const moveIndicatorTo = useCallback((key: string) => {
        const navEl = navRef.current;
        const targetEl = key ? itemRefs.current[key] : null;
        if (!navEl || !targetEl) {
            setIndicator((prev) => ({ ...prev, opacity: 0 }));
            return;
        }
        const navRect = navEl.getBoundingClientRect();
        const itemRect = targetEl.getBoundingClientRect();
        setIndicator({
            left: itemRect.left - navRect.left,
            width: itemRect.width,
            opacity: 1,
        });
    }, []);

    useEffect(() => {
        moveIndicatorTo(activeKey);
        const onResize = () => moveIndicatorTo(activeKey);
        window.addEventListener('resize', onResize);
        return () => window.removeEventListener('resize', onResize);
    }, [activeKey, moveIndicatorTo, url]);

    useEffect(() => {
        const onScroll = () => setScrolled(window.scrollY > 24);
        onScroll();
        window.addEventListener('scroll', onScroll, { passive: true });
        return () => window.removeEventListener('scroll', onScroll);
    }, []);

    useEffect(() => {
        const onKeyDown = (e: KeyboardEvent) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setSearchOpen((prev) => !prev);
            }
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);

    useEffect(() => {
        setMobileMenuOpen(false);
        setKegiatanOpen(false);
        setUserMenuOpen(false);
    }, [url]);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (kegiatanRef.current && !kegiatanRef.current.contains(event.target as Node)) {
                setKegiatanOpen(false);
            }
            if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
                setUserMenuOpen(false);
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
        `px-3 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.08em] transition-colors duration-200 ${
            active
                ? 'text-[var(--btn-primary)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
        }`;

    return (
        <>
            {/* STICKY TOP HEADER (Desktop & Mobile) */}
            <header
                className={`sticky top-0 z-40 w-full border-b border-[var(--border)] transition-all duration-300 ease-out ${
                    scrolled
                        ? 'bg-[var(--surface)]/95 backdrop-blur-md shadow-xs'
                        : 'bg-[var(--surface)]'
                }`}
            >
                <div
                    className={`max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 flex items-center justify-between gap-3 transition-[height] duration-300 ease-out ${
                        scrolled ? 'h-14 lg:h-[60px]' : 'h-16 lg:h-[72px]'
                    }`}
                >
                    {/* Brand Logo */}
                    <Link href="/" className="flex items-center gap-3 shrink-0 group">
                        <img
                            src="/images/logo-fktp.jpg"
                            alt="Logo FKTP SMKN 1 Cimahi"
                            className={`w-auto max-w-[96px] object-contain rounded-[4px] bg-white px-1.5 py-0.5 border border-[var(--border)] transition-all duration-300 ${
                                scrolled ? 'h-9' : 'h-11 sm:h-12'
                            }`}
                        />
                        <div className="min-w-0">
                            <span
                                className={`font-serif font-semibold leading-none tracking-tight text-[var(--text)] block transition-all duration-300 ${
                                    scrolled ? 'text-[19px]' : 'text-[22px]'
                                }`}
                            >
                                FKTP
                            </span>
                            <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] block mt-0.5">
                                SMKN 1 Cimahi
                            </span>
                        </div>
                    </Link>

                    {/* Desktop Horizontal Navigation with Sliding Indicator */}
                    <nav
                        ref={navRef}
                        aria-label="Menu Utama"
                        onMouseLeave={() => moveIndicatorTo(activeKey)}
                        className="hidden lg:flex items-center gap-0.5 relative py-1"
                    >
                        <span
                            aria-hidden="true"
                            style={{
                                transform: `translateX(${indicator.left}px)`,
                                width: `${indicator.width}px`,
                                opacity: indicator.opacity,
                            }}
                            className="pointer-events-none absolute bottom-0 left-0 h-[2px] rounded-full bg-[var(--btn-primary)] transition-all duration-300 ease-out"
                        />

                        {[
                            { key: 'beranda', label: 'Beranda', href: '/', active: isBeranda },
                            { key: 'tentang', label: 'Tentang', href: '/tentang', active: isTentang },
                            { key: 'anggota', label: 'Anggota', href: '/anggota', active: isAnggota },
                            { key: 'mentor', label: 'Mentor', href: '/mentor', active: isMentor },
                            { key: 'berita', label: 'Berita', href: '/berita', active: isBerita },
                        ].map((item) => (
                            <Link
                                key={item.key}
                                href={item.href}
                                ref={(el) => {
                                    itemRefs.current[item.key] = el as HTMLElement | null;
                                }}
                                onMouseEnter={() => moveIndicatorTo(item.key)}
                                onFocus={() => moveIndicatorTo(item.key)}
                                className={linkClass(item.active)}
                            >
                                {item.label}
                            </Link>
                        ))}

                        {/* Dropdown Kegiatan */}
                        <div className="relative" ref={kegiatanRef}>
                            <button
                                type="button"
                                ref={(el) => {
                                    itemRefs.current['kegiatan'] = el;
                                }}
                                onMouseEnter={() => moveIndicatorTo('kegiatan')}
                                onFocus={() => moveIndicatorTo('kegiatan')}
                                onClick={() => setKegiatanOpen(!kegiatanOpen)}
                                aria-expanded={kegiatanOpen}
                                aria-haspopup="menu"
                                className={`${linkClass(isKegiatan)} inline-flex items-center gap-1`}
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
                                    className="modal-enter absolute top-full left-0 mt-2 w-64 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] shadow-md p-2 z-50"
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

                        {[
                            { key: 'pendaftaran', label: 'Pendaftaran', href: '/pendaftaran', active: isPendaftaran },
                            { key: 'kontak', label: 'Kontak', href: '/kontak', active: isKontak },
                        ].map((item) => (
                            <Link
                                key={item.key}
                                href={item.href}
                                ref={(el) => {
                                    itemRefs.current[item.key] = el as HTMLElement | null;
                                }}
                                onMouseEnter={() => moveIndicatorTo(item.key)}
                                onFocus={() => moveIndicatorTo(item.key)}
                                className={linkClass(item.active)}
                            >
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {/* Right Utility Actions */}
                    <div className="flex items-center gap-2">
                        {/* Quick Search Trigger (Ctrl+K) */}
                        <button
                            type="button"
                            onClick={() => setSearchOpen(true)}
                            aria-label="Pencarian cepat (Ctrl+K)"
                            title="Pencarian cepat (Ctrl+K)"
                            className="h-9 px-2.5 sm:px-3 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--btn-primary)] text-[var(--text-secondary)] hover:text-[var(--text)] inline-flex items-center gap-2 transition-colors"
                        >
                            <Search size={14} />
                            <span className="hidden xl:inline text-[11px] font-medium">Cari...</span>
                            <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded-[3px] border border-[var(--border)] bg-[var(--surface)] text-[10px] font-mono text-[var(--text-secondary)]">
                                Ctrl K
                            </kbd>
                        </button>

                        <ThemeToggle variant="icon" />

                        {user ? (
                            <div className="relative hidden sm:block" ref={userMenuRef}>
                                <button
                                    type="button"
                                    onClick={() => setUserMenuOpen((prev) => !prev)}
                                    aria-expanded={userMenuOpen}
                                    aria-haspopup="menu"
                                    className="inline-flex items-center gap-2 px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] hover:border-[var(--btn-primary)] transition-colors cursor-pointer"
                                >
                                    {user.avatar_url ? (
                                        <img
                                            src={user.avatar_url}
                                            alt={user.name}
                                            className="w-5 h-5 rounded-full object-cover object-top border border-[var(--border)]"
                                        />
                                    ) : null}
                                    <span className="text-xs font-semibold text-[var(--text)] max-w-[110px] truncate">
                                        {user.name}
                                    </span>
                                    <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                        {user.role}
                                    </span>
                                    <ChevronDown
                                        size={14}
                                        className={`text-[var(--text-secondary)] transition-transform duration-200 ${userMenuOpen ? 'rotate-180' : ''}`}
                                    />
                                </button>

                                {userMenuOpen && (
                                    <div
                                        role="menu"
                                        className="modal-enter absolute right-0 top-full mt-2 w-56 bg-[var(--surface)] border border-[var(--border)] rounded-[4px] shadow-lg p-1.5 z-50 space-y-1"
                                    >
                                        <Link
                                            href={route('profile.edit')}
                                            role="menuitem"
                                            onClick={() => setUserMenuOpen(false)}
                                            className="block px-3 py-2 rounded-[4px] text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-alt)] hover:text-[var(--btn-primary)] transition-colors"
                                        >
                                            Edit Profil &amp; Kata Sandi
                                        </Link>
                                        {user.role !== 'user' && (
                                            <Link
                                                href="/dashboard"
                                                role="menuitem"
                                                onClick={() => setUserMenuOpen(false)}
                                                className="flex items-center justify-between px-3 py-2 rounded-[4px] text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-alt)] hover:text-[var(--btn-primary)] transition-colors"
                                            >
                                                <span>Buka Dashboard</span>
                                                <ArrowUpRight size={13} />
                                            </Link>
                                        )}
                                        <div className="border-t border-[var(--border)] pt-1">
                                            <Link
                                                href={route('logout')}
                                                method="post"
                                                as="button"
                                                role="menuitem"
                                                onClick={() => setUserMenuOpen(false)}
                                                className="w-full text-left px-3 py-2 rounded-[4px] text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
                                            >
                                                Keluar Akun
                                            </Link>
                                        </div>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <Link
                                href="/login"
                                className="editorial-btn-primary hidden sm:inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold uppercase tracking-[0.08em]"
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

            <QuickSearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />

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
                            { label: 'Anggota', href: '/anggota', active: isAnggota },
                            { label: 'Mentor', href: '/mentor', active: isMentor },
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
                            <div className="flex flex-col sm:flex-row gap-2">
                                <Link
                                    href={route('profile.edit')}
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="px-5 py-3 rounded-[4px] border border-[#39FF88]/50 text-[#39FF88] text-xs uppercase tracking-[0.08em] font-semibold flex items-center justify-center gap-2"
                                >
                                    <span>Edit Profil &amp; Kata Sandi</span>
                                </Link>
                                {user.role !== 'user' && (
                                    <Link
                                        href="/dashboard"
                                        onClick={() => setMobileMenuOpen(false)}
                                        className="px-5 py-3 rounded-[4px] bg-[#39FF88] text-[#070D1F] text-xs uppercase tracking-[0.08em] font-semibold flex items-center justify-center gap-2"
                                    >
                                        <span>Buka Dashboard ({user.role})</span>
                                        <ArrowUpRight size={16} />
                                    </Link>
                                )}
                                <Link
                                    href={route('logout')}
                                    method="post"
                                    as="button"
                                    onClick={() => setMobileMenuOpen(false)}
                                    className="px-5 py-3 rounded-[4px] border border-red-500/40 text-red-300 text-xs uppercase tracking-[0.08em] font-semibold flex items-center justify-center gap-2 cursor-pointer"
                                >
                                    <span>Keluar</span>
                                </Link>
                            </div>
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
