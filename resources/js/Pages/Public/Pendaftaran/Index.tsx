import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import { PageProps } from '@/types';
import { FormEventHandler, useState } from 'react';
import {
    AlertCircle,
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

export default function Index({ jurusanOptions = [] }: { jurusanOptions?: JurusanOption[] }) {
    const { auth } = usePage<PageProps>().props;
    const isLoggedIn = Boolean(auth?.user);

    const { data, setData, post, processing, errors, reset, recentlySuccessful } = useForm({
        nama_lengkap: '',
        no_hp: '',
        email: '',
        kelas: '',
        jurusan: jurusanOptions[0]?.label ?? '',
        alasan_gabung: '',
    });

    const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

    const validateClient = () => {
        const next: Record<string, string> = {};
        if (!data.nama_lengkap.trim()) next.nama_lengkap = 'Nama lengkap wajib diisi.';
        else if (data.nama_lengkap.trim().length < 3) next.nama_lengkap = 'Nama lengkap minimal 3 karakter.';

        if (!data.no_hp.trim()) next.no_hp = 'Nomor WhatsApp aktif wajib diisi.';
        else if (!/^(\+62|62|0)8[0-9]{7,12}$/.test(data.no_hp.trim())) {
            next.no_hp = 'Format nomor WhatsApp tidak valid (contoh: 081234567890).';
        }

        if (data.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim())) {
            next.email = 'Format alamat email tidak valid.';
        }

        if (!data.kelas.trim()) next.kelas = 'Tingkat / kelas wajib diisi.';
        if (!data.jurusan.trim()) next.jurusan = 'Jurusan wajib dipilih.';

        if (!data.alasan_gabung.trim()) next.alasan_gabung = 'Alasan bergabung wajib diisi.';
        else if (data.alasan_gabung.trim().length < 10) next.alasan_gabung = 'Alasan bergabung minimal 10 karakter.';
        else if (data.alasan_gabung.length > 2000) next.alasan_gabung = 'Alasan bergabung maksimal 2000 karakter.';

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

        post(route('pendaftaran.store'), {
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
                            Seleksi User Baru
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
                            <div className="mb-8 pb-6 border-b border-[var(--border)]">
                                <h2 className="font-serif text-3xl font-semibold text-[var(--text)] mb-2">
                                    Formulir Pendaftaran User
                                </h2>
                                <p className="text-[15px] text-[var(--text-secondary)] leading-[1.7]">
                                    Isi data diri Anda secara lengkap dan akurat di bawah ini. Pendaftaran akan ditinjau oleh pengurus sebelum akun keanggotaan resmi diaktifkan.
                                </p>
                            </div>

                            {recentlySuccessful && (
                                <div className="mb-6 p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--accent)] text-[var(--text)] text-sm flex items-start gap-3">
                                    <CheckCircle2 size={18} className="text-[var(--accent)] mt-0.5" />
                                    <div>
                                        <p className="font-semibold">Pendaftaran Berhasil Dikirim!</p>
                                        <p className="text-xs text-[var(--text-secondary)] mt-1">
                                            Data Anda telah tersimpan dan berstatus <strong>Menunggu Konfirmasi</strong>. Pengurus akan segera memverifikasi dan memberikan kredensial akun Anda.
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
                                <div>
                                    <label htmlFor="nama_lengkap" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                        Nama Lengkap <span className="text-red-600">*</span>
                                    </label>
                                    <input
                                        id="nama_lengkap"
                                        type="text"
                                        required
                                        value={data.nama_lengkap}
                                        onChange={(e) => {
                                            setData('nama_lengkap', e.target.value);
                                            setClientErrors((p) => ({ ...p, nama_lengkap: '' }));
                                        }}
                                        placeholder="Nama lengkap sesuai kartu pelajar"
                                        className={inputClass(getError('nama_lengkap'))}
                                    />
                                    {getError('nama_lengkap') && (
                                        <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                            <AlertCircle size={13} />
                                            <span>{getError('nama_lengkap')}</span>
                                        </p>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div>
                                        <label htmlFor="no_hp" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                            No. WhatsApp <span className="text-red-600">*</span>
                                        </label>
                                        <input
                                            id="no_hp"
                                            type="tel"
                                            required
                                            value={data.no_hp}
                                            onChange={(e) => {
                                                setData('no_hp', e.target.value);
                                                setClientErrors((p) => ({ ...p, no_hp: '' }));
                                            }}
                                            placeholder="Contoh: 081234567890"
                                            className={inputClass(getError('no_hp'))}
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
                                            onChange={(e) => {
                                                setData('email', e.target.value);
                                                setClientErrors((p) => ({ ...p, email: '' }));
                                            }}
                                            placeholder="email@sekolah.sch.id"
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

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                                    <div>
                                        <label htmlFor="kelas" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                            Tingkat / Kelas <span className="text-red-600">*</span>
                                        </label>
                                        <input
                                            id="kelas"
                                            type="text"
                                            required
                                            value={data.kelas}
                                            onChange={(e) => {
                                                setData('kelas', e.target.value);
                                                setClientErrors((p) => ({ ...p, kelas: '' }));
                                            }}
                                            placeholder="Contoh: X, XI, atau XII"
                                            className={inputClass(getError('kelas'))}
                                        />
                                        {getError('kelas') && (
                                            <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                                <AlertCircle size={13} />
                                                <span>{getError('kelas')}</span>
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="jurusan" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2">
                                            Jurusan / Peminatan <span className="text-red-600">*</span>
                                        </label>
                                        <select
                                            id="jurusan"
                                            required
                                            value={data.jurusan}
                                            onChange={(e) => {
                                                setData('jurusan', e.target.value);
                                                setClientErrors((p) => ({ ...p, jurusan: '' }));
                                            }}
                                            className={inputClass(getError('jurusan'))}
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
                                        onChange={(e) => {
                                            setData('alasan_gabung', e.target.value);
                                            setClientErrors((p) => ({ ...p, alasan_gabung: '' }));
                                        }}
                                        placeholder="Ceritakan minat Anda terhadap teknologi atau rekayasa dan apa yang ingin Anda capai di FKTP SMKN 1 Cimahi..."
                                        className={`${inputClass(getError('alasan_gabung'))} resize-y`}
                                    />
                                    {getError('alasan_gabung') && (
                                        <p className="text-red-600 text-xs mt-1.5 flex items-center gap-1">
                                            <AlertCircle size={13} />
                                            <span>{getError('alasan_gabung')}</span>
                                        </p>
                                    )}
                                </div>

                                <div className="pt-2">
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="editorial-btn-primary w-full sm:w-auto inline-flex items-center justify-center gap-2 px-8 py-3.5 text-xs font-semibold uppercase tracking-[0.08em] disabled:opacity-50"
                                    >
                                        <span>{processing ? 'Memproses Formulir...' : 'Daftar Sekarang'}</span>
                                        <ArrowRight size={14} />
                                    </button>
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
                                    <span>Syarat User</span>
                                </h3>
                                <ul className="space-y-3 text-sm text-[var(--text-secondary)]">
                                    <li className="flex items-start gap-2.5">
                                        <CheckCircle2 size={16} className="text-[var(--accent)] mt-0.5" />
                                        <span>Siswa aktif SMKN 1 Cimahi dari seluruh konsentrasi keahlian.</span>
                                    </li>
                                    <li className="flex items-start gap-2.5">
                                        <CheckCircle2 size={16} className="text-[var(--accent)] mt-0.5" />
                                        <span>Memiliki antusiasme di bidang sains, riset rekayasa, atau teknologi informasi.</span>
                                    </li>
                                    <li className="flex items-start gap-2.5">
                                        <CheckCircle2 size={16} className="text-[var(--accent)] mt-0.5" />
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
