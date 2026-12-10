import { useState, FormEventHandler } from 'react';
import { Head, Link, useForm, usePage } from '@inertiajs/react';
import ThemeToggle from '@/Components/ThemeToggle';
import { PageProps } from '@/types';
import { ArrowLeft, ArrowRight, Eye, EyeOff, Lock, ShieldCheck, UserCheck } from '@/Components/Icons';

export default function Login({
    status,
    canResetPassword,
}: {
    status?: string;
    canResetPassword?: boolean;
}) {
    const { flash } = usePage<PageProps>().props;
    const [showPassword, setShowPassword] = useState(false);
    const [clientErrors, setClientErrors] = useState<{ login?: string; password?: string }>({});

    const { data, setData, post, processing, errors, reset } = useForm({
        login: '',
        email: '',
        password: '',
        remember: false as boolean,
    });

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (processing) {
            return;
        }

        const nextErrors: { login?: string; password?: string } = {};
        if (!data.login.trim()) {
            nextErrors.login = 'Email atau username wajib diisi.';
        }
        if (!data.password) {
            nextErrors.password = 'Kata sandi wajib diisi.';
        } else if (data.password.length < 4) {
            nextErrors.password = 'Kata sandi minimal 4 karakter.';
        }

        setClientErrors(nextErrors);
        if (Object.keys(nextErrors).length > 0) {
            return;
        }

        post(route('login'), {
            onFinish: () => reset('password'),
        });
    };

    const handleLoginChange = (value: string) => {
        setData((prev) => ({
            ...prev,
            login: value,
            email: value,
        }));
    };

    const errorMessage = errors.login || errors.email;

    return (
        <div className="min-h-screen bg-[var(--bg)] text-[var(--text)] font-sans antialiased flex flex-col justify-between px-4 py-4 sm:px-8 sm:py-5">
            <Head title="Masuk - FKTP SMKN 1 Cimahi" />

            {/* TopBar Navigation */}
            <header className="w-full max-w-[1120px] mx-auto flex items-center justify-between pb-3" data-purpose="top-navigation">
                <Link href="/" className="flex items-center gap-3 group">
                    <img
                        src="/images/logo-fktp.jpg"
                        alt="Logo FKTP SMKN 1 Cimahi"
                        className="h-9 w-auto max-w-[54px] object-contain rounded-[4px] bg-white px-1 py-0.5 border border-[var(--border)]"
                    />
                    <div className="hidden sm:block">
                        <span className="font-serif text-lg font-semibold text-[var(--text)] leading-none block">
                            FKTP SMKN 1 Cimahi
                        </span>
                        <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                            Website Resmi Ekstrakurikuler FKTP SMKN 1 Cimahi
                        </span>
                    </div>
                </Link>

                <div className="flex items-center gap-2">
                    <ThemeToggle variant="icon" />
                    <Link
                        href="/"
                        className="editorial-btn-secondary inline-flex items-center gap-2 px-3.5 py-2 font-mono text-[11px] uppercase tracking-[0.08em]"
                    >
                        <ArrowLeft size={14} />
                        <span className="hidden sm:inline">Kembali ke Beranda</span>
                        <span className="sm:hidden">Beranda</span>
                    </Link>
                </div>
            </header>

            {/* Main Login Card Wrapper (Compact to fit 1 laptop screen) */}
            <main className="w-full max-w-[1120px] mx-auto my-auto py-2" data-purpose="auth-wrapper">
                <div className="bg-[var(--surface)] rounded-[4px] border border-[var(--border)] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
                    {/* Left Visual Branding Panel */}
                    <section
                        className="lg:col-span-6 relative overflow-hidden bg-[#0A1128] dark:bg-[#0E1733] border-b lg:border-b-0 lg:border-r border-[#1F2B52] p-6 sm:p-8 lg:p-10 text-white flex flex-col justify-between gap-6"
                        data-purpose="brand-visual-panel"
                    >
                        <div className="flex items-center gap-3">
                            <img
                                src="/images/logo-fktp.jpg"
                                alt="Logo FKTP SMKN 1 Cimahi"
                                className="h-10 w-auto max-w-[60px] object-contain rounded-[4px] bg-white px-1.5 py-0.5 border border-[#1F2B52]"
                            />
                            <div>
                                <span className="font-serif text-xl font-semibold text-white leading-none block">
                                    FKTP
                                </span>
                                <span className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#98A4C4]">
                                    SMKN 1 Cimahi
                                </span>
                            </div>
                        </div>

                        {/* Center Editorial Headline + Subtle Circuit SVG */}
                        <div className="my-auto py-2 space-y-5">
                            <svg
                                viewBox="0 0 280 76"
                                fill="none"
                                xmlns="http://www.w3.org/2000/svg"
                                className="w-full max-w-[240px] h-auto"
                                aria-hidden="true"
                            >
                                <path d="M8 20H92L116 40H188L212 20H272" stroke="#1E3A8A" strokeWidth="1.25" />
                                <path d="M8 60H76L100 40" stroke="#1F2B52" strokeWidth="1" />
                                <path d="M188 40L212 60H272" stroke="#1F2B52" strokeWidth="1" />
                                <rect x="128" y="26" width="44" height="28" rx="2" fill="#070D1F" stroke="#39FF88" strokeWidth="1" />
                                <circle cx="8" cy="20" r="3" fill="#39FF88" />
                                <circle cx="272" cy="20" r="3" fill="#39FF88" />
                                <circle cx="272" cy="60" r="3" fill="#1E3A8A" />
                            </svg>

                            <div className="space-y-2.5">
                                <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[#39FF88]">
                                    Area Anggota
                                </div>
                                <h1 className="font-serif text-3xl lg:text-4xl font-semibold text-white leading-[1.1]">
                                    Riset &amp; Inovasi FKTP
                                </h1>
                                <p className="text-[#98A4C4] text-sm leading-[1.65] max-w-md">
                                    Ruang kolaborasi digital civitas FKTP SMKN 1 Cimahi untuk tata kelola data, riset mutakhir, dan manajemen inovasi berkelanjutan.
                                </p>
                            </div>
                        </div>

                        {/* Footer indicator */}
                        <div className="pt-4 border-t border-[#1F2B52] flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.08em] text-[#98A4C4]">
                            <span>Forum Kancah Teknologi Pembangunan</span>
                            <span className="inline-flex items-center gap-1.5 text-[#39FF88]">
                                <ShieldCheck size={13} />
                                <span>Koneksi Terenkripsi</span>
                            </span>
                        </div>
                    </section>

                    {/* Right Form Panel */}
                    <section className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between bg-[var(--surface)]" data-purpose="auth-form-panel">
                        <div className="space-y-5 my-auto">
                            <div>
                                <h2 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)]">
                                    Masuk
                                </h2>
                                <p className="text-sm text-[var(--text-secondary)] mt-1">
                                    Gunakan email atau username terdaftar Anda
                                </p>
                            </div>

                            {(status || flash?.warning || flash?.error) && (
                                <div className="p-3 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--accent)] text-xs font-medium text-[var(--text)]">
                                    {flash?.warning || flash?.error || status}
                                </div>
                            )}

                            <form onSubmit={submit} noValidate className="space-y-4">
                                <div className="space-y-1.5" data-purpose="field-email-username">
                                    <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)]" htmlFor="login">
                                        Email atau Username
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-secondary)]">
                                            <UserCheck size={16} />
                                        </div>
                                        <input
                                            id="login"
                                            type="text"
                                            name="login"
                                            value={data.login}
                                            onChange={(e) => {
                                                handleLoginChange(e.target.value);
                                                setClientErrors((prev) => ({ ...prev, login: undefined }));
                                            }}
                                            placeholder="Email atau username Anda"
                                            required
                                            autoComplete="username"
                                            className="block w-full pl-10 pr-4 py-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-[4px] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--btn-primary)]"
                                        />
                                    </div>
                                    {(clientErrors.login || errorMessage) && (
                                        <p className="text-xs text-red-600 dark:text-red-400">
                                            {clientErrors.login || errorMessage}
                                        </p>
                                    )}
                                </div>

                                <div className="space-y-1.5" data-purpose="field-password">
                                    <label className="block font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)]" htmlFor="password">
                                        Kata Sandi
                                    </label>
                                    <div className="relative">
                                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[var(--text-secondary)]">
                                            <Lock size={16} />
                                        </div>
                                        <input
                                            id="password"
                                            type={showPassword ? 'text' : 'password'}
                                            name="password"
                                            value={data.password}
                                            onChange={(e) => {
                                                setData('password', e.target.value);
                                                setClientErrors((prev) => ({ ...prev, password: undefined }));
                                            }}
                                            placeholder="Kata sandi"
                                            required
                                            autoComplete="current-password"
                                            className="block w-full pl-10 pr-11 py-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-[4px] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--btn-primary)]"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPassword(!showPassword)}
                                            aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
                                            className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-[var(--text-secondary)] hover:text-[var(--text)] focus:outline-none"
                                        >
                                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                        </button>
                                    </div>
                                    {(clientErrors.password || errors.password) && (
                                        <p className="text-xs text-red-600 dark:text-red-400">
                                            {clientErrors.password || errors.password}
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-center justify-between pt-0.5">
                                    <label className="flex items-center cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            name="remember"
                                            checked={data.remember}
                                            onChange={(e) => setData('remember', e.target.checked)}
                                            className="w-4 h-4 rounded-[4px] border-[var(--border)] text-[var(--btn-primary)] focus:ring-0"
                                        />
                                        <span className="ml-2 text-xs text-[var(--text-secondary)]">Ingat saya</span>
                                    </label>

                                    {canResetPassword && (
                                        <Link
                                            href={route('password.request')}
                                            className="font-mono text-[11px] text-[var(--btn-primary)] hover:underline"
                                        >
                                            Lupa kata sandi?
                                        </Link>
                                    )}
                                </div>

                                <div className="pt-1">
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="editorial-btn-primary w-full py-3 px-6 font-mono text-xs uppercase tracking-[0.08em] font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
                                    >
                                        <span>{processing ? 'Memproses...' : 'Masuk'}</span>
                                        <ArrowRight size={15} />
                                    </button>
                                </div>
                            </form>
                        </div>

                        <div className="mt-5 pt-4 border-t border-[var(--border)] text-center" data-purpose="form-footer">
                            <p className="text-xs text-[var(--text-secondary)]">
                                Belum punya akun?{' '}
                                <Link href="/register" className="font-mono font-semibold text-[var(--btn-primary)] hover:underline">
                                    Daftar Akun
                                </Link>
                            </p>
                        </div>
                    </section>
                </div>
            </main>

            <footer className="w-full max-w-[1120px] mx-auto pt-3 text-center font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--text-secondary)]" data-purpose="site-copyright">
                <p>© 2026 Forum Kancah Teknologi Pembangunan SMKN 1 Cimahi. Seluruh hak cipta dilindungi undang-undang.</p>
            </footer>
        </div>
    );
}
