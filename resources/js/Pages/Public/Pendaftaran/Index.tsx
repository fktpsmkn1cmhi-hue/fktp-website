import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import { PageProps } from '@/types';
import { FormEventHandler, useEffect, useMemo, useState } from 'react';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    CheckCircle2,
    ChevronRight,
    GitBranch,
    HelpCircle,
    Home,
    ShieldCheck,
} from '@/Components/Icons';

interface JurusanOption {
    id: number;
    kode: string;
    nama: string;
    lama_studi: number;
    label: string;
}

interface AngkatanOption {
    id: number;
    angkatan_fktp: number;
    angkatan_sekolah: number;
    tahun: number;
    label: string;
}

const DRAFT_KEY = 'fktp_pendaftaran_draft_v1';

const STEPS = [
    { num: 1, label: 'Identitas & Kontak' },
    { num: 2, label: 'Data Sekolah' },
    { num: 3, label: 'Motivasi & Kirim' },
] as const;

export default function Index({
    jurusanOptions = [],
    angkatanOptions = [],
}: {
    jurusanOptions?: JurusanOption[];
    angkatanOptions?: AngkatanOption[];
}) {
    const { auth } = usePage<PageProps>().props;
    const isLoggedIn = Boolean(auth?.user);

    const angkatanSekolahChoices = useMemo(() => {
        const defaultRange = [51, 52, 53, 54, 55, 56, 57, 58, 59, 60];
        return Array.from(
            new Set([
                ...angkatanOptions.map((a) => a.angkatan_sekolah),
                ...defaultRange,
            ]),
        ).sort((a, b) => a - b);
    }, [angkatanOptions]);

    const loadDraft = () => {
        if (typeof window === 'undefined') return null;
        try {
            const raw = window.sessionStorage.getItem(DRAFT_KEY);
            return raw ? JSON.parse(raw) : null;
        } catch {
            return null;
        }
    };

    const initialDraft = loadDraft();

    const { data, setData, post, processing, errors, reset, recentlySuccessful } = useForm({
        nama_lengkap: initialDraft?.nama_lengkap ?? auth?.user?.name ?? '',
        no_hp: initialDraft?.no_hp ?? '',
        email: initialDraft?.email ?? auth?.user?.email ?? '',
        angkatan_sekolah: initialDraft?.angkatan_sekolah ?? String(angkatanSekolahChoices[0] ?? 51),
        jurusan: initialDraft?.jurusan ?? jurusanOptions[0]?.label ?? '',
        alasan_gabung: initialDraft?.alasan_gabung ?? '',
    });

    const [step, setStep] = useState<number>(initialDraft?.step ?? 1);
    const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
    const [touched, setTouched] = useState<Record<string, boolean>>({});

    // Persist draft in sessionStorage so switching steps or refreshing never loses input
    useEffect(() => {
        if (typeof window === 'undefined') return;
        try {
            window.sessionStorage.setItem(DRAFT_KEY, JSON.stringify({ ...data, step }));
        } catch {
            // ignore storage errors
        }
    }, [data, step]);

    const emitToast = (type: 'success' | 'error', text: string) => {
        window.dispatchEvent(new CustomEvent('fktp:toast', { detail: { type, text } }));
    };

    const validateField = (field: keyof typeof data, value: string): string => {
        const trimmed = value.trim();
        switch (field) {
            case 'nama_lengkap':
                if (!trimmed) return 'Nama lengkap wajib diisi.';
                if (trimmed.length < 3) return 'Nama lengkap minimal 3 karakter.';
                return '';
            case 'no_hp':
                if (!trimmed) return 'Nomor WhatsApp aktif wajib diisi.';
                if (!/^(\+62|62|0)8[0-9]{7,12}$/.test(trimmed)) {
                    return 'Format nomor WhatsApp tidak valid (contoh: 081234567890).';
                }
                return '';
            case 'email':
                if (trimmed && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
                    return 'Format alamat email tidak valid.';
                }
                return '';
            case 'angkatan_sekolah':
                if (!trimmed) return 'Angkatan sekolah wajib dipilih.';
                return '';
            case 'jurusan':
                if (!trimmed) return 'Jurusan wajib dipilih.';
                return '';
            case 'alasan_gabung':
                if (!trimmed) return 'Alasan bergabung wajib diisi.';
                if (trimmed.length < 10) return 'Alasan bergabung minimal 10 karakter.';
                if (value.length > 2000) return 'Alasan bergabung maksimal 2000 karakter.';
                return '';
            default:
                return '';
        }
    };

    const handleFieldChange = (field: keyof typeof data, value: string) => {
        setData(field, value);
        setTouched((prev) => ({ ...prev, [field]: true }));
        setClientErrors((prev) => ({ ...prev, [field]: validateField(field, value) }));
    };

    const validateFields = (fields: (keyof typeof data)[]) => {
        const nextErrors: Record<string, string> = {};
        const nextTouched: Record<string, boolean> = {};
        fields.forEach((f) => {
            nextTouched[f] = true;
            const err = validateField(f, data[f]);
            if (err) nextErrors[f] = err;
        });
        setTouched((prev) => ({ ...prev, ...nextTouched }));
        setClientErrors((prev) => ({ ...prev, ...nextErrors }));
        return Object.keys(nextErrors).length === 0;
    };

    const requireLogin = () => {
        if (!isLoggedIn) {
            router.visit(route('login'));
            return true;
        }
        return false;
    };

    const goNextStep = () => {
        if (requireLogin()) return;
        if (step === 1 && !validateFields(['nama_lengkap', 'no_hp', 'email'])) {
            emitToast('error', 'Periksa kembali identitas dan nomor WhatsApp Anda.');
            return;
        }
        if (step === 2 && !validateFields(['angkatan_sekolah', 'jurusan'])) {
            emitToast('error', 'Pilih angkatan sekolah dan jurusan terlebih dahulu.');
            return;
        }
        setStep((prev) => Math.min(3, prev + 1));
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (requireLogin()) return;
        if (processing) return;

        const allValid = validateFields([
            'nama_lengkap',
            'no_hp',
            'email',
            'angkatan_sekolah',
            'jurusan',
            'alasan_gabung',
        ]);
        if (!allValid) {
            emitToast('error', 'Masih ada kolom yang belum valid. Silakan periksa kembali.');
            return;
        }

        post(route('pendaftaran.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setClientErrors({});
                setTouched({});
                setStep(1);
                reset();
                try {
                    window.sessionStorage.removeItem(DRAFT_KEY);
                } catch {
                    // ignore
                }
            },
            onError: (serverErrors) => {
                if (serverErrors.nama_lengkap || serverErrors.no_hp || serverErrors.email) {
                    setStep(1);
                } else if (serverErrors.angkatan_sekolah || serverErrors.jurusan) {
                    setStep(2);
                } else {
                    setStep(3);
                }
                emitToast('error', 'Pendaftaran belum dapat dikirim. Periksa kolom bertanda merah.');
            },
        });
    };

    const getError = (field: keyof typeof data) => errors[field] || clientErrors[field];
    const isFieldValid = (field: keyof typeof data) =>
        Boolean(touched[field]) && Boolean(data[field].trim()) && !getError(field);

    const inputClass = (field: keyof typeof data) => {
        const hasError = getError(field);
        const valid = isFieldValid(field);
        return `w-full px-4 py-3 bg-[var(--bg)] rounded-[4px] text-[var(--text)] text-[15px] border focus:outline-none transition-colors ${
            hasError
                ? 'border-red-600 focus:border-red-600'
                : valid
                  ? 'border-[var(--accent)] focus:border-[var(--accent)]'
                  : 'border-[var(--border)] focus:border-[var(--btn-primary)]'
        }`;
    };

    const progressPercent = Math.round((step / STEPS.length) * 100);

    return (
        <PublicLayout>
            <Head title="Pendaftaran Anggota Baru - FKTP SMKN 1 Cimahi" />

            <section className="bg-[var(--surface)] border-b border-[var(--border)] py-12 lg:py-16">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <nav
                        aria-label="Breadcrumb"
                        className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-8"
                    >
                        <Link href={route('home')} className="hover:text-[var(--btn-primary)] transition-colors inline-flex items-center gap-1.5">
                            <Home size={13} />
                            <span>Beranda</span>
                        </Link>
                        <ChevronRight size={13} />
                        <span className="text-[var(--text)]">Pendaftaran Anggota</span>
                    </nav>

                    <div className="max-w-3xl space-y-4">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                            Seleksi Anggota Baru
                        </div>
                        <h1 className="font-serif text-[40px] sm:text-[54px] font-semibold text-[var(--text)] leading-[1.06]">
                            Bergabung Bersama FKTP SMKN 1 Cimahi
                        </h1>
                        <p className="text-[17px] text-[var(--text-secondary)] leading-[1.7] max-w-2xl">
                            Kembangkan potensi di bidang riset teknologi, robotika, IoT, dan rekayasa perangkat lunak bersama Forum Kancah Teknologi Pembangunan SMKN 1 Cimahi.
                        </p>
                    </div>
                </div>
            </section>

            <section className="py-12 lg:py-16 bg-[var(--bg)]">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                        <div className="lg:col-span-7 bg-[var(--surface)] p-6 sm:p-8 lg:p-10 rounded-[4px] border border-[var(--border)]">
                            <div className="mb-6 pb-6 border-b border-[var(--border)]">
                                <div className="flex items-center justify-between gap-4 mb-2">
                                    <h2 className="font-serif text-3xl font-semibold text-[var(--text)]">
                                        Formulir Pendaftaran
                                    </h2>
                                    <span className="font-mono text-xs font-semibold text-[var(--accent)]">
                                        Langkah {step}/{STEPS.length}
                                    </span>
                                </div>
                                <p className="text-[14px] text-[var(--text-secondary)] leading-[1.7]">
                                    Draft tersimpan otomatis di browser saat Anda berpindah langkah.
                                </p>

                                {/* Multi-step Progress Bar */}
                                <div className="mt-5 space-y-3">
                                    <div className="h-1.5 w-full rounded-full bg-[var(--surface-alt)] overflow-hidden">
                                        <div
                                            className="h-full bg-[var(--btn-primary)] transition-all duration-300 ease-out"
                                            style={{ width: `${progressPercent}%` }}
                                        />
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        {STEPS.map((s) => {
                                            const active = step === s.num;
                                            const done = step > s.num;
                                            return (
                                                <button
                                                    key={s.num}
                                                    type="button"
                                                    onClick={() => {
                                                        if (s.num < step) setStep(s.num);
                                                    }}
                                                    className={`text-left px-2.5 py-2 rounded-[4px] border transition-colors ${
                                                        active
                                                            ? 'border-[var(--btn-primary)] bg-[var(--surface-alt)] text-[var(--text)]'
                                                            : done
                                                              ? 'border-[var(--accent)]/50 bg-[var(--bg)] text-[var(--accent)] cursor-pointer'
                                                              : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)] opacity-70 cursor-default'
                                                    }`}
                                                >
                                                    <div className="font-mono text-[10px] uppercase tracking-[0.08em]">
                                                        0{s.num}
                                                    </div>
                                                    <div className="text-xs font-semibold truncate">{s.label}</div>
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {recentlySuccessful && (
                                <div className="mb-6 p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--accent)] text-[var(--text)] text-sm flex items-start gap-3">
                                    <CheckCircle2 size={18} className="text-[var(--accent)] mt-0.5 shrink-0" />
                                    <div>
                                        <p className="font-semibold">Pendaftaran Berhasil Dikirim!</p>
                                        <p className="text-xs text-[var(--text-secondary)] mt-1">
                                            Data Anda telah tersimpan dan berstatus <strong>Menunggu Konfirmasi</strong>. Pengurus akan segera memverifikasi pendaftaran Anda.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {!isLoggedIn && (
                                <div className="mb-6 p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--btn-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="text-sm text-[var(--text)]">
                                        <p className="font-semibold">Wajib Masuk Terlebih Dahulu</p>
                                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                            Silakan masuk ke akun Anda terlebih dahulu untuk mengisi dan mengirim formulir pendaftaran anggota.
                                        </p>
                                    </div>
                                    <Link
                                        href={route('login')}
                                        className="editorial-btn-primary px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] shrink-0 text-center"
                                    >
                                        Masuk
                                    </Link>
                                </div>
                            )}

                            <form
                                onSubmit={submit}
                                onFocusCapture={() => {
                                    if (!isLoggedIn) requireLogin();
                                }}
                                onClickCapture={() => {
                                    if (!isLoggedIn) requireLogin();
                                }}
                                className="space-y-6"
                                noValidate
                            >
                                {/* STEP 1: IDENTITAS & KONTAK */}
                                {step === 1 && (
                                    <div key="step-1" className="modal-enter space-y-5">
                                        <div>
                                            <label htmlFor="nama_lengkap" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                                Nama Lengkap <span className="text-red-600">*</span>
                                            </label>
                                            <input
                                                id="nama_lengkap"
                                                type="text"
                                                required
                                                value={data.nama_lengkap}
                                                onChange={(e) => handleFieldChange('nama_lengkap', e.target.value)}
                                                placeholder="Nama lengkap sesuai kartu pelajar"
                                                className={inputClass('nama_lengkap')}
                                            />
                                            {getError('nama_lengkap') && (
                                                <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                                    <AlertCircle size={13} />
                                                    <span>{getError('nama_lengkap')}</span>
                                                </p>
                                            )}
                                        </div>

                                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                            <div>
                                                <label htmlFor="no_hp" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                                    No. WhatsApp <span className="text-red-600">*</span>
                                                </label>
                                                <input
                                                    id="no_hp"
                                                    type="tel"
                                                    required
                                                    value={data.no_hp}
                                                    onChange={(e) => handleFieldChange('no_hp', e.target.value)}
                                                    placeholder="Contoh: 081234567890"
                                                    className={inputClass('no_hp')}
                                                />
                                                {getError('no_hp') && (
                                                    <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                                        <AlertCircle size={13} />
                                                        <span>{getError('no_hp')}</span>
                                                    </p>
                                                )}
                                            </div>

                                            <div>
                                                <label htmlFor="email" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                                    Email Aktif
                                                </label>
                                                <input
                                                    id="email"
                                                    type="email"
                                                    value={data.email}
                                                    onChange={(e) => handleFieldChange('email', e.target.value)}
                                                    placeholder="email@sekolah.sch.id"
                                                    className={inputClass('email')}
                                                />
                                                {getError('email') && (
                                                    <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                                        <AlertCircle size={13} />
                                                        <span>{getError('email')}</span>
                                                    </p>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* STEP 2: DATA SEKOLAH */}
                                {step === 2 && (
                                    <div key="step-2" className="modal-enter grid grid-cols-1 sm:grid-cols-2 gap-5">
                                        <div>
                                            <label htmlFor="angkatan_sekolah" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                                Angkatan Sekolah <span className="text-red-600">*</span>
                                            </label>
                                            <select
                                                id="angkatan_sekolah"
                                                required
                                                value={data.angkatan_sekolah}
                                                onChange={(e) => handleFieldChange('angkatan_sekolah', e.target.value)}
                                                className={inputClass('angkatan_sekolah')}
                                            >
                                                {angkatanSekolahChoices.map((num) => (
                                                    <option key={num} value={String(num)}>
                                                        Angkatan @{num}
                                                    </option>
                                                ))}
                                            </select>
                                            {getError('angkatan_sekolah') && (
                                                <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                                    <AlertCircle size={13} />
                                                    <span>{getError('angkatan_sekolah')}</span>
                                                </p>
                                            )}
                                            <p className="text-[11px] text-[var(--text-secondary)] mt-1.5">
                                                Kelas (A, B, atau C) akan dilengkapi setelah pendaftaran Anda diterima.
                                            </p>
                                        </div>

                                        <div>
                                            <label htmlFor="jurusan" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                                Jurusan / Peminatan <span className="text-red-600">*</span>
                                            </label>
                                            <select
                                                id="jurusan"
                                                required
                                                value={data.jurusan}
                                                onChange={(e) => handleFieldChange('jurusan', e.target.value)}
                                                className={inputClass('jurusan')}
                                            >
                                                <option value="" disabled>
                                                    -- Pilih Jurusan SMKN 1 Cimahi --
                                                </option>
                                                {jurusanOptions.map((j) => (
                                                    <option key={j.id} value={j.label}>
                                                        {j.label} — {j.lama_studi} Tahun
                                                    </option>
                                                ))}
                                            </select>
                                            {getError('jurusan') && (
                                                <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                                    <AlertCircle size={13} />
                                                    <span>{getError('jurusan')}</span>
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )}

                                {/* STEP 3: MOTIVASI & RINGKASAN */}
                                {step === 3 && (
                                    <div key="step-3" className="modal-enter space-y-5">
                                        <div>
                                            <div className="flex items-center justify-between mb-2">
                                                <label htmlFor="alasan_gabung" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                                    Alasan / Motivasi Bergabung <span className="text-red-600">*</span>
                                                </label>
                                                <span className={`text-[11px] font-medium ${data.alasan_gabung.length > 2000 ? 'text-red-600 font-bold' : 'text-[var(--text-secondary)]'}`}>
                                                    {data.alasan_gabung.length} / 2000
                                                </span>
                                            </div>
                                            <textarea
                                                id="alasan_gabung"
                                                rows={4}
                                                required
                                                value={data.alasan_gabung}
                                                onChange={(e) => handleFieldChange('alasan_gabung', e.target.value)}
                                                placeholder="Ceritakan minat Anda terhadap teknologi atau rekayasa dan apa yang ingin Anda capai di FKTP SMKN 1 Cimahi..."
                                                className={`${inputClass('alasan_gabung')} resize-y`}
                                            />
                                            {getError('alasan_gabung') && (
                                                <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                                    <AlertCircle size={13} />
                                                    <span>{getError('alasan_gabung')}</span>
                                                </p>
                                            )}
                                        </div>

                                        <div className="p-4 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] space-y-2 text-xs">
                                            <div className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                                Ringkasan Data Pendaftaran
                                            </div>
                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[var(--text-secondary)]">
                                                <div>Nama: <strong className="text-[var(--text)]">{data.nama_lengkap || '-'}</strong></div>
                                                <div>WhatsApp: <strong className="text-[var(--text)]">{data.no_hp || '-'}</strong></div>
                                                <div>Angkatan: <strong className="text-[var(--text)]">@{data.angkatan_sekolah}</strong></div>
                                                <div>Jurusan: <strong className="text-[var(--text)]">{data.jurusan || '-'}</strong></div>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                {/* Navigation Buttons */}
                                <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
                                    {step > 1 ? (
                                        <button
                                            type="button"
                                            onClick={() => setStep((s) => Math.max(1, s - 1))}
                                            className="editorial-btn-secondary px-5 py-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em]"
                                        >
                                            <ArrowLeft size={14} />
                                            <span>Kembali</span>
                                        </button>
                                    ) : (
                                        <span className="text-[11px] text-[var(--text-secondary)]">
                                            Kolom bertanda * wajib diisi.
                                        </span>
                                    )}

                                    {step < 3 ? (
                                        <button
                                            type="button"
                                            onClick={goNextStep}
                                            className="editorial-btn-primary px-6 py-3 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em]"
                                        >
                                            <span>Lanjut</span>
                                            <ArrowRight size={14} />
                                        </button>
                                    ) : (
                                        <button
                                            type="submit"
                                            disabled={processing}
                                            className="editorial-btn-primary px-8 py-3 inline-flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] disabled:opacity-50"
                                        >
                                            <span>{processing ? 'Memproses Formulir...' : 'Daftar Sekarang'}</span>
                                            <ArrowRight size={14} />
                                        </button>
                                    )}
                                </div>
                            </form>
                        </div>

                        <div className="lg:col-span-5 space-y-6">
                            <div className="bg-[var(--surface)] p-6 sm:p-8 rounded-[4px] border border-[var(--border)]">
                                <h3 className="font-serif text-2xl font-semibold text-[var(--text)] mb-6 pb-4 border-b border-[var(--border)] flex items-center gap-2.5">
                                    <GitBranch size={18} className="text-[var(--accent)]" />
                                    <span>Alur Pendaftaran</span>
                                </h3>
                                <ol className="relative border-l border-[var(--border)] ml-3 space-y-6 text-sm">
                                    <li className="ml-6 relative">
                                        <span className="absolute -left-[35px] top-0 flex items-center justify-center w-6 h-6 bg-[var(--btn-primary)] text-[var(--btn-primary-text)] rounded-[4px] text-[10px] font-semibold">
                                            01
                                        </span>
                                        <h4 className="font-semibold text-[var(--text)]">Isi Formulir Lengkap</h4>
                                        <p className="text-[var(--text-secondary)] text-xs mt-1 leading-relaxed">
                                            Lengkapi formulir pendaftaran dengan data diri dan kontak WhatsApp yang aktif.
                                        </p>
                                    </li>
                                    <li className="ml-6 relative">
                                        <span className="absolute -left-[35px] top-0 flex items-center justify-center w-6 h-6 bg-[var(--surface-alt)] text-[var(--text)] border border-[var(--border)] rounded-[4px] text-[10px] font-semibold">
                                            02
                                        </span>
                                        <h4 className="font-semibold text-[var(--text)]">Verifikasi Admin</h4>
                                        <p className="text-[var(--text-secondary)] text-xs mt-1 leading-relaxed">
                                            Pengurus akan memverifikasi kelayakan data dan mengkonfirmasi calon anggota.
                                        </p>
                                    </li>
                                    <li className="ml-6 relative">
                                        <span className="absolute -left-[35px] top-0 flex items-center justify-center w-6 h-6 bg-[#047857] text-white rounded-[4px] text-[10px] font-semibold">
                                            03
                                        </span>
                                        <h4 className="font-semibold text-[var(--text)]">Aktivasi Akun &amp; Bergabung</h4>
                                        <p className="text-[var(--text-secondary)] text-xs mt-1 leading-relaxed">
                                            Setelah disetujui, akun login anggota akan aktif untuk mengakses dashboard dan kegiatan komunitas.
                                        </p>
                                    </li>
                                </ol>
                            </div>

                            <div className="bg-[var(--surface)] p-6 sm:p-8 rounded-[4px] border border-[var(--border)]">
                                <h3 className="font-serif text-2xl font-semibold text-[var(--text)] mb-4 pb-3 border-b border-[var(--border)] flex items-center gap-2.5">
                                    <ShieldCheck size={18} className="text-[var(--btn-primary)]" />
                                    <span>Syarat Anggota</span>
                                </h3>
                                <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
                                    <li className="flex items-start gap-2.5">
                                        <CheckCircle2 size={16} className="text-[var(--accent)] mt-0.5 shrink-0" />
                                        <span>Siswa aktif SMKN 1 Cimahi dari seluruh konsentrasi keahlian.</span>
                                    </li>
                                    <li className="flex items-start gap-2.5">
                                        <CheckCircle2 size={16} className="text-[var(--accent)] mt-0.5 shrink-0" />
                                        <span>Memiliki antusiasme di bidang sains, riset rekayasa, atau teknologi informasi.</span>
                                    </li>
                                    <li className="flex items-start gap-2.5">
                                        <CheckCircle2 size={16} className="text-[var(--accent)] mt-0.5 shrink-0" />
                                        <span>Bersedia berkomitmen mengikuti kumpul rutin setiap Sabtu dan jadwal fleksibel yang disepakati.</span>
                                    </li>
                                </ul>
                            </div>

                            <div className="bg-[#0A1128] dark:bg-[#0E1733] text-white border border-[#1F2B52] p-6 rounded-[4px] space-y-3">
                                <h4 className="font-serif text-xl font-semibold flex items-center gap-2">
                                    <HelpCircle size={18} className="text-[#39FF88]" />
                                    <span>Butuh Bantuan?</span>
                                </h4>
                                <p className="text-xs text-[#98A4C4] leading-relaxed">
                                    Mengalami kendala saat mengisi formulir pendaftaran? Hubungi tim helpdesk WhatsApp kami.
                                </p>
                                <a
                                    href="https://api.whatsapp.com/send?phone=6283876509110&text=Halo%20Admin%20FKTP%20SMKN%201%20Cimahi,%20saya%20mengalami%20kendala%20saat%20mendaftar%20anggota"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[#39FF88] hover:underline"
                                >
                                    <span>Chat Helpdesk WhatsApp</span>
                                    <ArrowUpRight size={14} />
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
