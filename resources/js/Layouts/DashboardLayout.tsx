import { ReactNode, useState, useEffect } from 'react';
import { Link, usePage } from '@inertiajs/react';
import { PageProps } from '@/types';
import ThemeToggle from '@/Components/ThemeToggle';
import OnboardingModal from '@/Components/OnboardingModal';
import {
    AlertCircle,
    BookOpen,
    Building2,
    Calendar,
    CheckCircle2,
    ChevronDown,
    ExternalLink,
    FileText,
    GraduationCap,
    ImageIcon,
    KeyRound,
    LayoutGrid,
    LogOut,
    Menu,
    MessageSquare,
    Newspaper,
    Trash2,
    UserCheck,
    Users,
    X,
} from '@/Components/Icons';

interface DashboardLayoutProps {
    title?: string;
    description?: string;
    children: ReactNode;
}

export default function DashboardLayout({ title, description, children }: DashboardLayoutProps) {
    const { props, url } = usePage<PageProps>();
    const user = props.auth?.user;
    const [flashMsg, setFlashMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
    const [sidebarOpen, setSidebarOpen] = useState(false);

    const isAnggotaGroupActive = url.startsWith('/dashboard/anggota');
    const [anggotaMenuOpen, setAnggotaMenuOpen] = useState<boolean>(isAnggotaGroupActive);

    useEffect(() => {
        setSidebarOpen(false);
        if (url.startsWith('/dashboard/anggota')) {
            setAnggotaMenuOpen(true);
        }
    }, [url]);

    useEffect(() => {
        if (props.flash?.success) {
            setFlashMsg({ type: 'success', text: props.flash.success });
        } else if (props.flash?.error) {
            setFlashMsg({ type: 'error', text: props.flash.error });
        }
    }, [props.flash]);

    useEffect(() => {
        if (!sidebarOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') setSidebarOpen(false);
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [sidebarOpen]);

    const role = user?.role || 'user';

    const getDashboardRoute = () => {
        switch (role) {
            case 'admin':
                return '/admin/dashboard';
            case 'pengurus':
                return '/pengurus/dashboard';
            case 'mentor':
                return '/mentor/dashboard';
            case 'anggota':
                return '/anggota/dashboard';
            default:
                return '/dashboard';
        }
    };

    const dashboardPath = getDashboardRoute();

    const isDashboardActive =
        url === dashboardPath ||
        url === '/dashboard' ||
        url === '/admin/dashboard' ||
        url === '/pengurus/dashboard' ||
        url === '/mentor/dashboard' ||
        url === '/anggota/dashboard';

    const isAuthorized = user?.is_authorized_officer || role === 'admin';
    const canViewPengurus = role === 'admin' || role === 'mentor' || Boolean(user?.is_pengurus_inti);
    const isAnggota = role === 'anggota';

    const isJurusanTab = url.includes('tab=jurusan');
    const isDaftarAnggotaActive = url.startsWith('/dashboard/anggota') && !isJurusanTab;

    const topMenuItems = [
        {
            label: 'Tanya Agen',
            href: '/dashboard/tanya-agen',
            active: url.startsWith('/dashboard/tanya-agen'),
            icon: <MessageSquare size={17} />,
        },
        {
            label: 'Pengumuman Internal',
            href: '/dashboard/pengumuman',
            active: url.startsWith('/dashboard/pengumuman'),
            icon: <Newspaper size={17} />,
        },
        ...(!isAnggota
            ? [
                  {
                      label: 'Notulensi',
                      href: '/dashboard/notulensi',
                      active: url.startsWith('/dashboard/notulensi'),
                      icon: <FileText size={17} />,
                  },
                  {
                      label: 'Laporan',
                      href: '/dashboard/laporan',
                      active: url.startsWith('/dashboard/laporan'),
                      icon: <FileText size={17} />,
                  },
              ]
            : []),
        {
            label: isAnggota ? 'Kas Saya' : 'Keuangan & Kas',
            href: '/dashboard/keuangan',
            active: url.startsWith('/dashboard/keuangan'),
            icon: <Building2 size={17} />,
        },
        {
            label: 'Materi & Draft',
            href: '/dashboard/materi',
            active: url.startsWith('/dashboard/materi'),
            icon: <BookOpen size={17} />,
        },
        {
            label: 'Dokumentasi',
            href: '/dashboard/dokumentasi',
            active: url.startsWith('/dashboard/dokumentasi'),
            icon: <ImageIcon size={17} />,
        },
        ...(!isAnggota
            ? [
                  {
                      label: 'Pengumuman & Berita',
                      href: '/dashboard/berita',
                      active: url.startsWith('/dashboard/berita'),
                      icon: <Newspaper size={17} />,
                  },
              ]
            : []),
    ];

    const bottomMenuItems = [
        ...(canViewPengurus
            ? [
                  {
                      label: 'Kelola Pengurus',
                      href: '/dashboard/pengurus',
                      active: url.startsWith('/dashboard/pengurus'),
                      icon: <Building2 size={17} />,
                  },
              ]
            : []),
        ...(role === 'admin'
            ? [
                  {
                      label: 'Kelola Mentor',
                      href: '/admin/mentor',
                      active: url.startsWith('/admin/mentor'),
                      icon: <UserCheck size={17} />,
                  },
              ]
            : []),
        {
            label: 'Kumpul Rutin',
            href: '/dashboard/kumpul-rutin',
            active: url.startsWith('/dashboard/kumpul-rutin'),
            icon: <Calendar size={17} />,
        },
        ...(role === 'admin' || role === 'pengurus'
            ? [
                  {
                      label: 'Baru Dihapus',
                      href: '/dashboard/tong-sampah',
                      active: url.startsWith('/dashboard/tong-sampah'),
                      icon: <Trash2 size={17} />,
                  },
              ]
            : []),
    ];

    const navItemClass = (active: boolean) =>
        `flex items-center gap-3 px-3 py-2.5 rounded-[4px] border-l-2 text-sm transition-colors ${
            active
                ? 'border-[var(--btn-primary)] bg-[var(--surface-alt)] text-[var(--btn-primary)] font-semibold'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-alt)]'
        }`;

    return (
        <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] flex flex-col lg:flex-row font-sans antialiased">
            {/* Flash Toast Notification */}
            {flashMsg && (
                <div className="fixed top-20 lg:top-6 right-4 lg:right-6 z-50 w-[calc(100%-2rem)] max-w-md">
                    <div
                        role="status"
                        className={`p-4 rounded-[4px] border bg-[var(--surface)] flex items-start gap-3 shadow-sm ${
                            flashMsg.type === 'success'
                                ? 'border-[var(--accent)] text-[var(--text)]'
                                : 'border-red-600 text-[var(--text)]'
                        }`}
                    >
                        {flashMsg.type === 'success' ? (
                            <CheckCircle2 size={18} className="text-[var(--accent)] mt-0.5" />
                        ) : (
                            <AlertCircle size={18} className="text-red-600 mt-0.5" />
                        )}
                        <div className="flex-1 text-sm leading-relaxed">{flashMsg.text}</div>
                        <button
                            type="button"
                            onClick={() => setFlashMsg(null)}
                            aria-label="Tutup notifikasi"
                            className="text-[var(--text-secondary)] hover:text-[var(--text)]"
                        >
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}

            {/* Mobile Top Header (Mengikuti Light/Dark Mode) */}
            <header className="lg:hidden fixed top-0 inset-x-0 z-30 h-16 bg-[var(--surface)] text-[var(--text)] px-4 flex items-center justify-between border-b border-[var(--border)]">
                <Link href="/" className="flex items-center gap-2.5">
                    <img
                        src="/images/logo-fktp.jpg"
                        alt="Logo FKTP SMKN 1 Cimahi"
                        className="h-10 w-auto max-w-[72px] rounded-[4px] bg-white object-contain px-1 py-0.5 border border-[var(--border)]"
                    />
                    <div>
                        <span className="font-serif text-lg font-semibold leading-none block text-[var(--text)]">
                            FKTP SMKN 1 Cimahi
                        </span>
                        <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--accent)]">
                            Area {role}
                        </span>
                    </div>
                </Link>
                <button
                    type="button"
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="h-9 px-3 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.08em]"
                    aria-label="Menu Navigasi"
                >
                    {sidebarOpen ? <X size={16} /> : <Menu size={16} />}
                    <span>Menu</span>
                </button>
            </header>

            {/* Mobile Drawer Overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-[#0A1128]/70 z-40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Left Sidebar Workspace Rail (Mengikuti Light/Dark Mode) */}
            <aside
                className={`
                    fixed inset-y-0 left-0 z-50 w-[268px] bg-[var(--surface)] text-[var(--text)] border-r border-[var(--border)] transition-transform duration-300 ease-out flex flex-col justify-between overflow-y-auto
                    lg:sticky lg:top-0 lg:h-screen lg:shrink-0 lg:translate-x-0
                    ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
                `}
                data-purpose="sidebar-navigation"
            >
                <div className="p-5">
                    <div className="flex lg:hidden justify-end mb-2">
                        <button
                            type="button"
                            onClick={() => setSidebarOpen(false)}
                            className="p-1.5 rounded-[4px] border border-[var(--border)] text-[var(--text-secondary)] hover:text-[var(--text)]"
                            aria-label="Tutup Menu"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Brand Header */}
                    <Link
                        href="/"
                        className="flex items-center gap-3 pb-5 border-b border-[var(--border)] group"
                    >
                        <img
                            src="/images/logo-fktp.jpg"
                            alt="Logo FKTP SMKN 1 Cimahi"
                            className="h-11 w-auto max-w-[84px] rounded-[4px] bg-white object-contain px-1.5 py-0.5 border border-[var(--border)]"
                        />
                        <div className="min-w-0">
                            <span className="font-serif text-lg font-semibold text-[var(--text)] leading-tight block">
                                FKTP SMKN 1 Cimahi
                            </span>
                            <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--accent)] block mt-0.5">
                                Area {role}
                            </span>
                        </div>
                    </Link>

                    {/* Navigation Links */}
                    <nav aria-label="Menu Navigasi" className="mt-5 space-y-1" data-purpose="sidebar-menu">
                        <Link href={dashboardPath} className={navItemClass(isDashboardActive)}>
                            <LayoutGrid size={17} />
                            <span>Dashboard</span>
                        </Link>

                        {user && role !== 'mentor' && (
                            <Link
                                href={`/profil/${user.id}?edit=1`}
                                className={navItemClass(url.startsWith(`/profil/${user.id}`))}
                            >
                                <UserCheck size={17} />
                                <span>Edit Profil &amp; Portofolio</span>
                            </Link>
                        )}

                        {topMenuItems.map((item) => (
                            <Link key={item.label} href={item.href} className={navItemClass(item.active)}>
                                <span>{item.icon}</span>
                                <span>{item.label}</span>
                            </Link>
                        ))}

                        {/* Group: Kelola Anggota (Admin & Pengurus Inti) atau Daftar Anggota (Pengurus biasa / Mentor) */}
                        {!isAnggota && (
                            isAuthorized ? (
                                <div className="pt-1">
                                    <button
                                        type="button"
                                        onClick={() => setAnggotaMenuOpen((prev) => !prev)}
                                        aria-expanded={anggotaMenuOpen}
                                        className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-[4px] border-l-2 text-sm transition-colors ${
                                            isAnggotaGroupActive
                                                ? 'border-[var(--btn-primary)] bg-[var(--surface-alt)] text-[var(--btn-primary)] font-semibold'
                                                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-alt)]'
                                        }`}
                                    >
                                        <span className="flex items-center gap-3">
                                            <Users size={17} />
                                            <span>Kelola Anggota</span>
                                        </span>
                                        <ChevronDown
                                            size={15}
                                            className={`transition-transform duration-200 ${anggotaMenuOpen ? 'rotate-180' : ''}`}
                                        />
                                    </button>

                                    {anggotaMenuOpen && (
                                        <div className="mt-1 ml-4 pl-3 border-l border-[var(--border)] space-y-1">
                                            <Link
                                                href="/dashboard/anggota"
                                                className={`flex items-center gap-2.5 px-3 py-2 rounded-[4px] text-xs font-medium transition-colors ${
                                                    isDaftarAnggotaActive
                                                        ? 'bg-[var(--surface-alt)] text-[var(--btn-primary)] font-semibold'
                                                        : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-alt)]'
                                                }`}
                                            >
                                                <Users size={14} />
                                                <span>Daftar Anggota</span>
                                            </Link>

                                            <Link
                                                href="/dashboard/anggota?tab=jurusan"
                                                className={`flex items-center gap-2.5 px-3 py-2 rounded-[4px] text-xs font-medium transition-colors ${
                                                    isJurusanTab
                                                        ? 'bg-[var(--surface-alt)] text-[var(--btn-primary)] font-semibold'
                                                        : 'text-[var(--text-secondary)] hover:text-[var(--text)] hover:bg-[var(--surface-alt)]'
                                                }`}
                                            >
                                                <BookOpen size={14} />
                                                <span>Kelola Jurusan</span>
                                            </Link>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <Link href="/dashboard/anggota" className={navItemClass(isAnggotaGroupActive)}>
                                    <Users size={17} />
                                    <span>Daftar Anggota</span>
                                </Link>
                            )
                        )}

                        {bottomMenuItems.map((item) => (
                            <Link key={item.label} href={item.href} className={navItemClass(item.active)}>
                                <span>{item.icon}</span>
                                <span>{item.label}</span>
                            </Link>
                        ))}

                        <div className="pt-3 mt-3 border-t border-[var(--border)]">
                            <Link
                                href="/"
                                className="flex items-center justify-between px-3 py-2.5 rounded-[4px] text-sm text-[var(--text-secondary)] hover:text-[var(--btn-primary)] hover:bg-[var(--surface-alt)] transition-colors"
                            >
                                <span className="flex items-center gap-3">
                                    <ExternalLink size={16} />
                                    <span>Web Publik</span>
                                </span>
                            </Link>
                        </div>
                    </nav>
                </div>

                {/* Footer Controls */}
                <div className="p-5 border-t border-[var(--border)] space-y-3" data-purpose="sidebar-footer">
                    {user && (
                        <Link
                            href={route('profile.edit')}
                            className="flex items-center gap-3 p-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] hover:border-[var(--btn-primary)] transition-colors"
                            title="Ketuk untuk edit foto, nama, email, atau kata sandi"
                        >
                            <div className="w-9 h-9 rounded-[4px] overflow-hidden border border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-center shrink-0">
                                {user.avatar_url ? (
                                    <img
                                        src={user.avatar_url}
                                        alt={user.name}
                                        className="w-full h-full object-cover object-top"
                                    />
                                ) : (
                                    <span className="text-xs font-bold text-[var(--btn-primary)]">
                                        {(user.name || 'U').slice(0, 2).toUpperCase()}
                                    </span>
                                )}
                            </div>
                            <div className="min-w-0 flex-1">
                                <div className="text-xs font-semibold text-[var(--text)] truncate">{user.name}</div>
                                <div className="text-[10px] text-[var(--text-secondary)] truncate">
                                    Edit Profil &amp; Kata Sandi
                                </div>
                            </div>
                        </Link>
                    )}

                    <ThemeToggle variant="sidebar" />

                    <Link
                        href={route('logout')}
                        method="post"
                        as="button"
                        className="w-full py-2.5 px-4 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] hover:border-red-500 hover:text-red-600 dark:hover:text-red-400 text-[var(--text)] font-mono text-[11px] uppercase tracking-[0.08em] flex items-center justify-center gap-2 transition-colors"
                    >
                        <LogOut size={15} />
                        <span>Keluar</span>
                    </Link>
                </div>
            </aside>

            {/* Main Workspace Wrapper */}
            <main className="flex-1 min-w-0 pt-16 lg:pt-0" data-purpose="dashboard-wrapper">
                <div className="max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-8">
                    {(title || description) && (
                        <div className="mb-8 pb-6 border-b border-[var(--border)]">
                            {title && (
                                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)]">
                                    {title}
                                </h1>
                            )}
                            {description && (
                                <p className="text-[15px] text-[var(--text-secondary)] mt-1">
                                    {description}
                                </p>
                            )}
                        </div>
                    )}

                    <section className="flex flex-col gap-6" data-purpose="dashboard-main-content">
                        {children}
                    </section>
                </div>
            </main>

            <OnboardingModal />
        </div>
    );
}
