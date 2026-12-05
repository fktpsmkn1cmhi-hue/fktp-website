import { FormEvent, useEffect } from 'react';
import { Link, useForm, usePage } from '@inertiajs/react';
import { PageProps } from '@/types';
import SkillTagInput from '@/Components/SkillTagInput';
import DropzoneUpload from '@/Components/DropzoneUpload';
import { AlertCircle, LogOut, ShieldCheck } from '@/Components/Icons';

const KELAS_OPTIONS = ['A', 'B', 'C'] as const;

export default function OnboardingModal() {
    const { auth } = usePage<PageProps>().props;
    const user = auth?.user;
    const needsOnboarding = Boolean(user?.needs_onboarding);

    const { data, setData, post, processing, progress, errors } = useForm<{
        tanggal_lahir: string;
        kelas: string;
        keahlian: string;
        foto: File | null;
    }>({
        tanggal_lahir: '',
        kelas: 'A',
        keahlian: '',
        foto: null,
    });

    useEffect(() => {
        if (!needsOnboarding) return;
        const prev = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = prev;
        };
    }, [needsOnboarding]);

    if (!needsOnboarding || !user) return null;

    const skillsCount = data.keahlian
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean).length;

    const jurusanMatch = (user.jurusan || '').match(/\(([^)]+)\)\s*$/);
    const jurusanKode = jurusanMatch ? jurusanMatch[1].trim() : '';

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post(route('onboarding.complete'), {
            preserveScroll: true,
            forceFormData: true,
        });
    };

    return (
        <div
            className="fixed inset-0 z-[9999] bg-[#0A1128]/85 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Lengkapi Data Anggota Baru"
        >
            <div className="w-full max-w-lg max-h-[90vh] bg-[var(--surface)] border border-[var(--border)] rounded-[6px] shadow-2xl flex flex-col overflow-hidden">
                <div className="h-1.5 w-full bg-[#2563EB]" />

                <div className="px-6 py-5 border-b border-[var(--border)] bg-[var(--surface-alt)] space-y-1">
                    <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                        <ShieldCheck size={14} />
                        <span>Selamat Bergabung di FKTP SMKN 1 Cimahi</span>
                    </div>
                    <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                        Lengkapi Data Profil Anda
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                        Pendaftaran Anda telah diterima! Wajib lengkapi data berikut agar profil Anda aktif dan tampil di katalog Anggota.
                    </p>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
                    <DropzoneUpload
                        id="onboarding-foto"
                        label="Foto Profil (Opsional, JPG/PNG/WEBP, maks 2 MB)"
                        accept="image/jpeg,image/png,image/webp"
                        hint="Foto potret formal/semi-formal untuk kartu profil Anggota"
                        file={data.foto}
                        onFileChange={(f) => setData('foto', f)}
                        progress={progress?.percentage ?? null}
                        error={errors.foto}
                    />

                    <div>
                        <label
                            htmlFor="onboarding-tgl"
                            className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5"
                        >
                            Tanggal Lahir <span className="text-red-500">*</span>
                        </label>
                        <input
                            id="onboarding-tgl"
                            type="date"
                            required
                            max={new Date().toISOString().split('T')[0]}
                            value={data.tanggal_lahir}
                            onChange={(e) => setData('tanggal_lahir', e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--btn-primary)]"
                        />
                        {errors.tanggal_lahir && (
                            <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                                <AlertCircle size={13} />
                                <span>{errors.tanggal_lahir}</span>
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="onboarding-kelas"
                            className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5"
                        >
                            Kelas <span className="text-red-500">*</span>
                        </label>
                        <select
                            id="onboarding-kelas"
                            required
                            value={data.kelas}
                            onChange={(e) => setData('kelas', e.target.value)}
                            className="w-full px-3.5 py-2.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--btn-primary)]"
                        >
                            {KELAS_OPTIONS.map((k) => (
                                <option key={k} value={k}>
                                    {jurusanKode ? `${jurusanKode} ${k}` : `Kelas ${k}`}
                                </option>
                            ))}
                        </select>
                        {errors.kelas && (
                            <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                                <AlertCircle size={13} />
                                <span>{errors.kelas}</span>
                            </p>
                        )}
                    </div>

                    <div>
                        <label
                            htmlFor="onboarding-keahlian"
                            className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5"
                        >
                            Keahlian Utama (Minimal 3, Maksimal 5) <span className="text-red-500">*</span>
                        </label>
                        <SkillTagInput
                            id="onboarding-keahlian"
                            value={data.keahlian}
                            onChange={(csv) => setData('keahlian', csv)}
                            minTags={3}
                            maxTags={5}
                            hasError={Boolean(errors.keahlian)}
                        />
                        {errors.keahlian && (
                            <p className="text-xs text-red-500 mt-1 flex items-center gap-1">
                                <AlertCircle size={13} />
                                <span>{errors.keahlian}</span>
                            </p>
                        )}
                    </div>

                    <div className="pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                        <Link
                            href={route('logout')}
                            method="post"
                            as="button"
                            className="px-4 py-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] hover:text-red-500 hover:border-red-500 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                            <LogOut size={14} />
                            <span>Keluar Akun</span>
                        </Link>

                        <button
                            type="submit"
                            disabled={processing || skillsCount < 3 || skillsCount > 5}
                            className="editorial-btn-primary px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] disabled:opacity-50 cursor-pointer"
                        >
                            {processing ? 'Menyimpan...' : 'Simpan & Lanjutkan'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
