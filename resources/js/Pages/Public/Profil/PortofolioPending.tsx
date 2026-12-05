import { useState } from 'react';
import { Head, Link, router } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck } from '@/Components/Icons';

interface Props {
    message?: string;
    hasRequestedVerification?: boolean;
    requestedAt?: string | null;
}

export default function PortofolioPending({
    message = 'Akunmu menunggu verifikasi',
    hasRequestedVerification = false,
}: Props) {
    const [requested, setRequested] = useState(hasRequestedVerification);
    const [submitting, setSubmitting] = useState(false);

    const handleRequestVerification = () => {
        if (submitting || requested) return;
        setSubmitting(true);
        router.post(
            route('verifikasi.request'),
            {},
            {
                preserveScroll: true,
                onSuccess: () => setRequested(true),
                onFinish: () => setSubmitting(false),
            }
        );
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
                                    : 'Portofolio anggota dan pengurus FKTP SMKN 1 Cimahi hanya dapat diakses oleh akun yang sudah diverifikasi Admin. Klik tombol di bawah untuk mengajukan permintaan verifikasi akun Anda.'}
                            </p>
                        </div>

                        {!requested && (
                            <div className="pt-1">
                                <button
                                    type="button"
                                    disabled={submitting}
                                    onClick={handleRequestVerification}
                                    className="editorial-btn-primary px-6 py-3 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-2 disabled:opacity-50"
                                >
                                    <ShieldCheck size={15} />
                                    <span>{submitting ? 'Mengirim Permintaan...' : 'Ajukan Verifikasi Akun'}</span>
                                </button>
                            </div>
                        )}

                        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
                            <Link
                                href={route('tentang')}
                                className="editorial-btn-secondary px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-2"
                            >
                                <ArrowLeft size={14} />
                                <span>Kembali ke Struktur</span>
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
