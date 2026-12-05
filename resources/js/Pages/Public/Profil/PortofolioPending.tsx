import { FormEvent, useState } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import { AlertCircle, ArrowLeft, CheckCircle2, Lock, ShieldCheck } from '@/Components/Icons';

interface Props {
    message?: string;
    hasRequestedVerification?: boolean;
    requestedAt?: string | null;
    verificationReason?: string | null;
}

export default function PortofolioPending({
    message = 'Akunmu menunggu verifikasi',
    hasRequestedVerification = false,
    verificationReason = null,
}: Props) {
    const [requested, setRequested] = useState(hasRequestedVerification);
    const [submittedReason, setSubmittedReason] = useState<string | null>(verificationReason);

    const { data, setData, post, processing, errors } = useForm({
        alasan: verificationReason || '',
    });

    const handleRequestVerification = (e: FormEvent) => {
        e.preventDefault();
        if (processing || requested) return;
        post(route('verifikasi.request'), {
            preserveScroll: true,
            onSuccess: () => {
                setRequested(true);
                setSubmittedReason(data.alasan.trim());
            },
        });
    };

    return (
        <PublicLayout>
            <Head title="Akses Portofolio Terbatas - FKTP SMKN 1 Cimahi" />

            <section className="py-20 lg:py-28 bg-[var(--bg)]">
                <div className="max-w-xl mx-auto px-4 sm:px-8">
                    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-8 sm:p-10 text-center space-y-6">
                        <div className="w-14 h-14 mx-auto rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--btn-primary)] flex items-center justify-center">
                            {requested ? <CheckCircle2 size={24} className="text-[var(--accent)]" /> : <Lock size={24} />}
                        </div>

                        <div className="space-y-2">
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] block">
                                Akses Portofolio Terbatas
                            </span>
                            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-[var(--text)]">
                                {message}
                            </h1>
                            <p className="text-[15px] text-[var(--text-secondary)] leading-[1.7]">
                                {requested
                                    ? 'Permintaan verifikasi akun Anda sudah dikirim ke Admin FKTP. Silakan tunggu persetujuan agar dapat membuka halaman dan berkas portofolio.'
                                    : 'Portofolio anggota dan pengurus FKTP SMKN 1 Cimahi hanya dapat diakses oleh akun yang sudah diverifikasi Admin. Sertakan alasan Anda ingin melihat portofolio untuk mengajukan verifikasi.'}
                            </p>
                        </div>

                        {requested && submittedReason && (
                            <div className="text-left p-4 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] space-y-1">
                                <span className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)] block">
                                    Alasan yang Diajukan
                                </span>
                                <p className="text-xs sm:text-sm text-[var(--text)] leading-relaxed">
                                    {submittedReason}
                                </p>
                            </div>
                        )}

                        {!requested && (
                            <form onSubmit={handleRequestVerification} className="text-left space-y-4 pt-1">
                                <div>
                                    <div className="flex items-center justify-between mb-1.5">
                                        <label
                                            htmlFor="alasan-verifikasi"
                                            className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]"
                                        >
                                            Alasan Melihat Portofolio <span className="text-red-500">*</span>
                                        </label>
                                        <span className="text-[11px] text-[var(--text-secondary)]">
                                            {data.alasan.length}/500
                                        </span>
                                    </div>
                                    <textarea
                                        id="alasan-verifikasi"
                                        rows={3}
                                        required
                                        minLength={10}
                                        maxLength={500}
                                        value={data.alasan}
                                        onChange={(e) => setData('alasan', e.target.value)}
                                        placeholder="Contoh: Saya dari perusahaan/instansi X ingin meninjau portofolio siswa FKTP untuk keperluan magang atau kolaborasi proyek..."
                                        className="w-full px-3.5 py-2.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] focus:outline-none focus:border-[var(--btn-primary)] resize-y"
                                    />
                                    {errors.alasan && (
                                        <p className="text-xs text-red-500 mt-1.5 flex items-center gap-1">
                                            <AlertCircle size={13} />
                                            <span>{errors.alasan}</span>
                                        </p>
                                    )}
                                </div>

                                <div className="text-center">
                                    <button
                                        type="submit"
                                        disabled={processing || data.alasan.trim().length < 10}
                                        className="editorial-btn-primary w-full sm:w-auto px-6 py-3 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 disabled:opacity-50"
                                    >
                                        <ShieldCheck size={15} />
                                        <span>{processing ? 'Mengirim Permintaan...' : 'Ajukan Verifikasi Akun'}</span>
                                    </button>
                                </div>
                            </form>
                        )}

                        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                            <Link
                                href={route('anggota.katalog')}
                                className="editorial-btn-secondary px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-2"
                            >
                                <ArrowLeft size={14} />
                                <span>Kembali ke Anggota</span>
                            </Link>
                            <Link
                                href={route('dashboard')}
                                className="editorial-btn-secondary px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em]"
                            >
                                Buka Dashboard
                            </Link>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
