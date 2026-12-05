import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import { PageProps } from '@/types';
import { FormEventHandler, useState } from 'react';
import {
    AlertCircle,
    ArrowUpRight,
    Calendar,
    CheckCircle2,
    ChevronRight,
    Home,
    Mail,
    MapPin,
    MessageSquare,
    Send,
} from '@/Components/Icons';

export default function Kontak() {
    const { auth } = usePage<PageProps>().props;
    const isLoggedIn = Boolean(auth?.user);

    const { data, setData, post, processing, errors, reset, recentlySuccessful } = useForm({
        nama: '',
        email: '',
        subjek: '',
        pesan: '',
    });

    const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

    const validateClient = () => {
        const next: Record<string, string> = {};
        if (!data.nama.trim()) next.nama = 'Nama lengkap wajib diisi.';
        else if (data.nama.trim().length > 100) next.nama = 'Nama lengkap maksimal 100 karakter.';

        if (!data.email.trim()) next.email = 'Alamat email wajib diisi.';
        else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) next.email = 'Format alamat email tidak valid.';

        if (!data.subjek.trim()) next.subjek = 'Subjek pesan wajib diisi.';
        else if (data.subjek.trim().length > 150) next.subjek = 'Subjek pesan maksimal 150 karakter.';

        if (!data.pesan.trim()) next.pesan = 'Isi pesan wajib diisi.';
        else if (data.pesan.trim().length < 5) next.pesan = 'Isi pesan minimal 5 karakter.';
        else if (data.pesan.length > 3000) next.pesan = 'Isi pesan maksimal 3000 karakter.';

        setClientErrors(next);
        return Object.keys(next).length === 0;
    };

    const requireLogin = () => {
        if (!isLoggedIn) {
            router.visit(route('login'));
            return true;
        }
        return false;
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (requireLogin()) return;
        if (processing) return;
        if (!validateClient()) return;

        post(route('kontak.store'), {
            preserveScroll: true,
            onSuccess: () => {
                setClientErrors({});
                reset();
            },
        });
    };

    const getError = (field: keyof typeof data) => errors[field] || clientErrors[field];

    const inputClass = (hasError?: string) =>
        `w-full px-4 py-3 bg-[var(--bg)] rounded-[4px] text-[var(--text)] text-[15px] border focus:outline-none transition-colors ${
            hasError
                ? 'border-red-600 focus:border-red-600'
                : 'border-[var(--border)] focus:border-[var(--btn-primary)]'
        }`;

    return (
        <PublicLayout>
            <Head title="Hubungi Kami - FKTP SMKN 1 Cimahi" />

            {/* Header */}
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
                        <span className="text-[var(--text)]">Kontak</span>
                    </nav>

                    <div className="max-w-3xl space-y-4">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                            Sekretariat &amp; Korespondensi
                        </div>
                        <h1 className="font-serif text-[40px] sm:text-[54px] font-semibold text-[var(--text)] leading-[1.06]">
                            Hubungi FKTP SMKN 1 Cimahi
                        </h1>
                        <p className="text-[17px] text-[var(--text-secondary)] leading-[1.7] max-w-2xl">
                            Punya pertanyaan seputar keorganisasian, ide kolaborasi riset teknologi, atau pendaftaran anggota baru? Silakan hubungi kami melalui saluran berikut.
                        </p>
                    </div>
                </div>
            </section>

            {/* Main Content */}
            <section className="py-12 lg:py-16 bg-[var(--bg)]">
                <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12 space-y-12">
                    {/* Asymmetric Contact Spec Strip */}
                    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[var(--border)]">
                        <div className="lg:col-span-5 p-6 sm:p-8 flex items-start gap-4">
                            <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--btn-primary)] flex items-center justify-center shrink-0">
                                <MapPin size={18} />
                            </div>
                            <div className="space-y-1">
                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                    Sekretariat FKTP
                                </div>
                                <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    SMKN 1 Cimahi
                                </h3>
                                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                                    Jl. Mahar Martanegara No. 48, Kelurahan Utama, Kecamatan Cimahi Selatan, Kota Cimahi, Jawa Barat 40533
                                </p>
                            </div>
                        </div>

                        <div className="lg:col-span-4 p-6 sm:p-8 flex items-start gap-4">
                            <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--btn-primary)] flex items-center justify-center shrink-0">
                                <Mail size={18} />
                            </div>
                            <div className="space-y-1">
                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                    Email Resmi
                                </div>
                                <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    Email Resmi
                                </h3>
                                <a
                                    href="mailto:fktpsmkn1cmhi@gmail.com"
                                    className="text-sm font-medium text-[var(--btn-primary)] hover:underline block"
                                >
                                    fktpsmkn1cmhi@gmail.com
                                </a>
                                <p className="text-xs text-[var(--text-secondary)]">Respon cepat oleh pengurus humas</p>
                            </div>
                        </div>

                        <div className="lg:col-span-3 p-6 sm:p-8 flex items-start gap-4">
                            <div className="w-10 h-10 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[var(--accent)] flex items-center justify-center shrink-0">
                                <MessageSquare size={18} />
                            </div>
                            <div className="space-y-1">
                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                    Helpdesk
                                </div>
                                <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    WhatsApp
                                </h3>
                                <a
                                    href="https://api.whatsapp.com/send?phone=6283876509110&text=Halo%20Admin%20FKTP%20SMKN%201%20Cimahi,%20saya%20ingin%20bertanya"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--accent)] hover:underline"
                                >
                                    <span>+62 838-7650-9110</span>
                                    <ArrowUpRight size={14} />
                                </a>
                                <a
                                    href="https://api.whatsapp.com/send?phone=6285187276744&text=Halo%20Admin%20FKTP%20SMKN%201%20Cimahi,%20saya%20ingin%20bertanya"
                                    target="_blank"
                                    rel="noreferrer"
                                    className="block text-xs text-[var(--text-secondary)] hover:underline"
                                >
                                    Alternatif: 0851-8727-6744
                                </a>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
                        {/* Form Kontak (7 Cols) */}
                        <div className="lg:col-span-7 bg-[var(--surface)] p-6 sm:p-8 lg:p-10 rounded-[4px] border border-[var(--border)]">
                            <div className="mb-8 pb-6 border-b border-[var(--border)]">
                                <h2 className="font-serif text-3xl font-semibold text-[var(--text)] mb-2">
                                    Kirim Pesan Langsung
                                </h2>
                                <p className="text-[15px] text-[var(--text-secondary)]">
                                    Sampaikan pesan, masukan, atau pertanyaan Anda. Tim pengurus FKTP SMKN 1 Cimahi akan merespon via email.
                                </p>
                            </div>

                            {recentlySuccessful && (
                                <div className="mb-6 p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--accent)] text-[var(--text)] text-sm flex items-start gap-3">
                                    <CheckCircle2 size={18} className="text-[var(--accent)] mt-0.5" />
                                    <div>
                                        <p className="font-semibold">Pesan Anda Berhasil Terkirim!</p>
                                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                            Terima kasih telah menghubungi FKTP SMKN 1 Cimahi. Kami akan segera membalas ke email Anda.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {!isLoggedIn && (
                                <div className="mb-6 p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--btn-primary)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                    <div className="text-sm text-[var(--text)]">
                                        <p className="font-semibold">Wajib Masuk untuk Mengirim Pesan</p>
                                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                            Silakan masuk ke akun Anda terlebih dahulu untuk mengirim pesan ke pengurus FKTP SMKN 1 Cimahi.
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
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div>
                                        <label htmlFor="nama" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                            Nama Lengkap <span className="text-red-600">*</span>
                                        </label>
                                        <input
                                            id="nama"
                                            type="text"
                                            required
                                            value={data.nama}
                                            onChange={(e) => {
                                                setData('nama', e.target.value);
                                                setClientErrors((prev) => ({ ...prev, nama: '' }));
                                            }}
                                            placeholder="Contoh: Muhammad Farhan"
                                            className={inputClass(getError('nama'))}
                                        />
                                        {getError('nama') && (
                                            <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                                <AlertCircle size={13} />
                                                <span>{getError('nama')}</span>
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="email" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                            Alamat Email <span className="text-red-600">*</span>
                                        </label>
                                        <input
                                            id="email"
                                            type="email"
                                            required
                                            value={data.email}
                                            onChange={(e) => {
                                                setData('email', e.target.value);
                                                setClientErrors((prev) => ({ ...prev, email: '' }));
                                            }}
                                            placeholder="nama@email.com"
                                            className={inputClass(getError('email'))}
                                        />
                                        {getError('email') && (
                                            <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                                <AlertCircle size={13} />
                                                <span>{getError('email')}</span>
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="subjek" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                        Subjek / Topik <span className="text-red-600">*</span>
                                    </label>
                                    <input
                                        id="subjek"
                                        type="text"
                                        required
                                        value={data.subjek}
                                        onChange={(e) => {
                                            setData('subjek', e.target.value);
                                            setClientErrors((prev) => ({ ...prev, subjek: '' }));
                                        }}
                                        placeholder="Contoh: Permohonan Kerja Sama Riset / Informasi Lomba"
                                        className={inputClass(getError('subjek'))}
                                    />
                                    {getError('subjek') && (
                                        <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                            <AlertCircle size={13} />
                                            <span>{getError('subjek')}</span>
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <label htmlFor="pesan" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                            Isi Pesan <span className="text-red-600">*</span>
                                        </label>
                                        <span className={`text-[11px] font-medium ${data.pesan.length > 3000 ? 'text-red-600 font-bold' : 'text-[var(--text-secondary)]'}`}>
                                            {data.pesan.length} / 3000
                                        </span>
                                    </div>
                                    <textarea
                                        id="pesan"
                                        rows={5}
                                        required
                                        value={data.pesan}
                                        onChange={(e) => {
                                            setData('pesan', e.target.value);
                                            setClientErrors((prev) => ({ ...prev, pesan: '' }));
                                        }}
                                        placeholder="Tuliskan pesan atau pertanyaan Anda secara rinci di sini..."
                                        className={`${inputClass(getError('pesan'))} resize-y`}
                                    />
                                    {getError('pesan') && (
                                        <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                            <AlertCircle size={13} />
                                            <span>{getError('pesan')}</span>
                                        </p>
                                    )}
                                </div>

                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="editorial-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.08em] disabled:opacity-50"
                                >
                                    <span>{processing ? 'Mengirim Pesan...' : 'Kirim Pesan'}</span>
                                    <Send size={14} />
                                </button>
                            </form>
                        </div>

                        {/* Sidebar: Kumpul Rutin & Peta (5 Cols) */}
                        <div className="lg:col-span-5 space-y-6">
                            {/* Bagian Kumpul Rutin (Menggantikan Jam Operasional) */}
                            <div className="bg-[#0A1128] dark:bg-[#0E1733] text-white border border-[#1F2B52] p-6 sm:p-8 rounded-[4px]">
                                <h3 className="font-serif text-2xl font-semibold mb-4 flex items-center gap-3 pb-4 border-b border-[#1F2B52]">
                                    <Calendar size={18} className="text-[#39FF88]" />
                                    <span>Kumpul Rutin</span>
                                </h3>
                                <p className="text-sm text-[#DCE3F5] leading-[1.7] mb-5">
                                    Kegiatan kumpul rutin ekstrakurikuler FKTP SMKN 1 Cimahi dilaksanakan <strong className="text-white">2 hari seminggu</strong>:
                                </p>
                                <div className="space-y-4 text-sm">
                                    <div className="flex justify-between items-center pb-3 border-b border-[#1F2B52]">
                                        <span className="text-[#98A4C4]">Hari Pertama</span>
                                        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-[#39FF88]">
                                            Setiap Sabtu (Tetap)
                                        </span>
                                    </div>
                                    <div className="flex justify-between items-start gap-4 pt-1">
                                        <span className="text-[#98A4C4]">Hari Kedua</span>
                                        <span className="text-xs font-semibold uppercase tracking-[0.08em] text-white text-right">
                                            1 Hari Fleksibel Sesuai Kesepakatan
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Google Maps Embed */}
                            <div className="bg-[var(--surface)] p-6 rounded-[4px] border border-[var(--border)]">
                                <div className="flex items-center gap-2 mb-4 pb-3 border-b border-[var(--border)]">
                                    <MapPin size={16} className="text-[var(--btn-primary)]" />
                                    <h4 className="font-serif text-xl font-semibold text-[var(--text)]">
                                        Lokasi SMKN 1 Cimahi
                                    </h4>
                                </div>
                                <div className="aspect-[4/3] w-full rounded-[4px] overflow-hidden border border-[var(--border)] bg-[var(--bg)]">
                                    <iframe
                                        title="Peta Lokasi FKTP SMKN 1 Cimahi"
                                        src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3960.9616!2d107.5376!3d-6.8965!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2e68e43e8ebf7617%3A0x501e8f1fc2974e0!2sSMK%20Negeri%201%20Cimahi!5e0!3m2!1sid!2sid!4v1710000000000!5m2!1sid!2sid"
                                        width="100%"
                                        height="100%"
                                        style={{ border: 0 }}
                                        allowFullScreen={false}
                                        loading="lazy"
                                        referrerPolicy="no-referrer-when-downgrade"
                                    />
                                </div>
                                <p className="text-xs font-medium text-[var(--text-secondary)] mt-3 text-center">
                                    Jl. Mahar Martanegara No. 48, Kelurahan Utama, Kecamatan Cimahi Selatan, Kota Cimahi, Jawa Barat 40533
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
