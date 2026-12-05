import { FormEventHandler, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import {
    AlertCircle,
    ArrowLeft,
    ArrowUpRight,
    CheckCircle2,
    FileText,
    ImageIcon,
    ShieldCheck,
    Trash2,
} from '@/Components/Icons';

interface PortofolioItem {
    id: number;
    judul: string;
    deskripsi: string;
    kategori: string;
    file_name: string;
    mime_type: string;
    file_size: number;
    is_pdf: boolean;
    is_image: boolean;
    tautan_eksternal: string | null;
    tanggal_karya: string | null;
    file_url: string;
    created_at: string;
}

interface Props {
    profil: {
        id: number;
        name: string;
        avatar_url: string | null;
        jabatan: string;
        divisi: string;
        angkatan: string;
        bio: string;
        keahlian: string;
    };
    portofolios: PortofolioItem[];
    isOwner: boolean;
}

export default function PortofolioPage({ profil, portofolios, isOwner }: Props) {
    const [showAddForm, setShowAddForm] = useState(false);
    const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

    const { data, setData, post, processing, errors, reset, recentlySuccessful } = useForm<{
        judul: string;
        kategori: string;
        deskripsi: string;
        tautan_eksternal: string;
        tanggal_karya: string;
        file_portofolio: File | null;
    }>({
        judul: '',
        kategori: 'Karya Teknologi',
        deskripsi: '',
        tautan_eksternal: '',
        tanggal_karya: '',
        file_portofolio: null,
    });

    const validateClient = () => {
        const next: Record<string, string> = {};
        if (!data.judul.trim()) next.judul = 'Judul karya portofolio wajib diisi.';
        else if (data.judul.trim().length < 3) next.judul = 'Judul karya minimal 3 karakter.';

        if (!data.deskripsi.trim()) next.deskripsi = 'Deskripsi karya wajib diisi.';
        else if (data.deskripsi.trim().length < 10) next.deskripsi = 'Deskripsi karya minimal 10 karakter.';

        if (!data.file_portofolio) {
            next.file_portofolio = 'Berkas portofolio (PDF atau gambar) wajib diunggah.';
        } else {
            const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
            if (!allowed.includes(data.file_portofolio.type)) {
                next.file_portofolio = 'Berkas portofolio hanya mendukung format PDF, JPG, PNG, atau WEBP.';
            } else if (data.file_portofolio.size > 5 * 1024 * 1024) {
                next.file_portofolio = 'Ukuran berkas portofolio maksimal 5 MB.';
            }
        }

        if (data.tautan_eksternal.trim() && !/^https?:\/\/.+/.test(data.tautan_eksternal.trim())) {
            next.tautan_eksternal = 'Format tautan eksternal harus diawali http:// atau https://.';
        }

        setClientErrors(next);
        return Object.keys(next).length === 0;
    };

    const submitCreate: FormEventHandler = (e) => {
        e.preventDefault();
        if (processing) return;
        if (!validateClient()) return;

        post(route('profil.portofolio.store', profil.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setClientErrors({});
                reset();
                setShowAddForm(false);
            },
        });
    };

    const handleDelete = (item: PortofolioItem) => {
        if (!confirm(`Hapus karya portofolio "${item.judul}"?`)) return;
        router.delete(route('portofolio.destroy', item.id), { preserveScroll: true });
    };

    const getError = (field: keyof typeof data) => errors[field] || clientErrors[field];

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    };

    return (
        <PublicLayout>
            <Head title={`Portofolio ${profil.name} - FKTP SMKN 1 Cimahi`} />

            <section className="bg-[var(--surface)] border-b border-[var(--border)] py-10 lg:py-14">
                <div className="max-w-[1080px] mx-auto px-4 sm:px-8">
                    <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                        <Link
                            href={route('profil.show', profil.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)] hover:underline"
                        >
                            <ArrowLeft size={14} />
                            <span>Kembali ke Profil {profil.name}</span>
                        </Link>

                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                            <ShieldCheck size={14} />
                            <span>Akses Terverifikasi Admin</span>
                        </span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                        <div>
                            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                {profil.divisi} • {profil.angkatan}
                            </div>
                            <h1 className="font-serif text-3xl sm:text-5xl font-semibold text-[var(--text)] mt-1">
                                Portofolio {profil.name}
                            </h1>
                        </div>

                        {isOwner && (
                            <button
                                type="button"
                                onClick={() => setShowAddForm(!showAddForm)}
                                className="editorial-btn-primary px-5 py-3 text-xs font-semibold uppercase tracking-[0.08em] self-start sm:self-auto"
                            >
                                {showAddForm ? 'Tutup Form' : 'Tambah Karya Portofolio'}
                            </button>
                        )}
                    </div>
                </div>
            </section>

            <section className="py-12 bg-[var(--bg)]">
                <div className="max-w-[1080px] mx-auto px-4 sm:px-8 space-y-8">
                    {recentlySuccessful && (
                        <div className="p-4 rounded-[4px] bg-[var(--surface)] border border-[var(--accent)] text-sm text-[var(--text)] flex items-center gap-2.5">
                            <CheckCircle2 size={18} className="text-[var(--accent)]" />
                            <span>Karya portofolio berhasil disimpan secara aman di penyimpanan privat.</span>
                        </div>
                    )}

                    {/* Form Tambah Portofolio (Hanya Pemilik) */}
                    {isOwner && showAddForm && (
                        <div className="bg-[var(--surface)] border border-[var(--btn-primary)] rounded-[4px] p-6 sm:p-8 space-y-5">
                            <div className="pb-4 border-b border-[var(--border)]">
                                <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    Unggah Karya Portofolio Baru
                                </h2>
                                <p className="text-xs text-[var(--text-secondary)] mt-1">
                                    Berkas disimpan secara privat dan hanya dapat diakses oleh akun yang telah diverifikasi admin.
                                </p>
                            </div>

                            <form onSubmit={submitCreate} className="space-y-5" noValidate>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div>
                                        <label htmlFor="pf-judul" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Judul Karya <span className="text-red-600">*</span>
                                        </label>
                                        <input
                                            id="pf-judul"
                                            type="text"
                                            value={data.judul}
                                            onChange={(e) => setData('judul', e.target.value)}
                                            placeholder="Contoh: Sistem Monitoring Suhu Berbasis ESP32"
                                            className="w-full px-4 py-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-[4px] text-sm text-[var(--text)]"
                                        />
                                        {getError('judul') && (
                                            <p className="text-red-600 text-xs mt-1 flex items-center gap-1">
                                                <AlertCircle size={12} />
                                                <span>{getError('judul')}</span>
                                            </p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="pf-kategori" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Kategori <span className="text-red-600">*</span>
                                        </label>
                                        <input
                                            id="pf-kategori"
                                            type="text"
                                            value={data.kategori}
                                            onChange={(e) => setData('kategori', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-[4px] text-sm text-[var(--text)]"
                                        />
                                        {getError('kategori') && <p className="text-red-600 text-xs mt-1">{getError('kategori')}</p>}
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="pf-deskripsi" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                        Deskripsi Karya <span className="text-red-600">*</span>
                                    </label>
                                    <textarea
                                        id="pf-deskripsi"
                                        rows={4}
                                        value={data.deskripsi}
                                        onChange={(e) => setData('deskripsi', e.target.value)}
                                        placeholder="Jelaskan latar belakang, teknologi yang digunakan, dan hasil karya Anda..."
                                        className="w-full px-4 py-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-[4px] text-sm text-[var(--text)]"
                                    />
                                    {getError('deskripsi') && (
                                        <p className="text-red-600 text-xs mt-1 flex items-center gap-1">
                                            <AlertCircle size={12} />
                                            <span>{getError('deskripsi')}</span>
                                        </p>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div>
                                        <label htmlFor="pf-tautan" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Tautan Eksternal (Opsional)
                                        </label>
                                        <input
                                            id="pf-tautan"
                                            type="url"
                                            value={data.tautan_eksternal}
                                            onChange={(e) => setData('tautan_eksternal', e.target.value)}
                                            placeholder="https://github.com/..."
                                            className="w-full px-4 py-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-[4px] text-sm text-[var(--text)]"
                                        />
                                        {getError('tautan_eksternal') && <p className="text-red-600 text-xs mt-1">{getError('tautan_eksternal')}</p>}
                                    </div>

                                    <div>
                                        <label htmlFor="pf-tanggal" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Tanggal Karya (Opsional)
                                        </label>
                                        <input
                                            id="pf-tanggal"
                                            type="date"
                                            value={data.tanggal_karya}
                                            onChange={(e) => setData('tanggal_karya', e.target.value)}
                                            className="w-full px-4 py-2.5 bg-[var(--bg)] border border-[var(--border)] rounded-[4px] text-sm text-[var(--text)]"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="pf-file" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                        Berkas Portofolio (PDF, JPG, PNG, atau WEBP — maks 5 MB) <span className="text-red-600">*</span>
                                    </label>
                                    <input
                                        id="pf-file"
                                        type="file"
                                        accept=".pdf,.jpg,.jpeg,.png,.webp"
                                        onChange={(e) => setData('file_portofolio', e.target.files?.[0] ?? null)}
                                        className="w-full text-sm text-[var(--text)] file:mr-4 file:py-2 file:px-4 file:rounded-[4px] file:border file:border-[var(--border)] file:bg-[var(--bg)] file:text-xs file:font-semibold"
                                    />
                                    {getError('file_portofolio') && (
                                        <p className="text-red-600 text-xs mt-1 flex items-center gap-1">
                                            <AlertCircle size={12} />
                                            <span>{getError('file_portofolio')}</span>
                                        </p>
                                    )}
                                </div>

                                <div className="pt-2">
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="editorial-btn-primary px-6 py-3 text-xs font-semibold uppercase tracking-[0.08em] disabled:opacity-50"
                                    >
                                        {processing ? 'Mengunggah Karya...' : 'Simpan Portofolio'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    )}

                    {/* Daftar Portofolio */}
                    {portofolios.length === 0 ? (
                        <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] p-12 text-center space-y-3">
                            <FileText size={28} className="mx-auto text-[var(--text-secondary)] opacity-50" />
                            <h3 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                Belum Ada Karya Portofolio
                            </h3>
                            <p className="text-sm text-[var(--text-secondary)] max-w-md mx-auto">
                                {isOwner
                                    ? 'Tambahkan karya terbaik Anda (dokumen PDF atau gambar proyek) agar dapat dilihat oleh civitas FKTP yang terverifikasi.'
                                    : `${profil.name} belum mengunggah karya portofolio.`}
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {portofolios.map((item) => (
                                <article key={item.id} className="editorial-card overflow-hidden flex flex-col justify-between">
                                    {item.is_image && (
                                        <div className="h-52 border-b border-[var(--border)] bg-[var(--surface-alt)] overflow-hidden">
                                            <img
                                                src={item.file_url}
                                                alt={item.judul}
                                                className="w-full h-full object-cover"
                                            />
                                        </div>
                                    )}
                                    <div className="p-6 space-y-4 flex-1 flex flex-col justify-between">
                                        <div className="space-y-3">
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="px-2.5 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                                    {item.kategori}
                                                </span>
                                                <span className="text-[11px] font-medium text-[var(--text-secondary)]">
                                                    {formatSize(item.file_size)}
                                                </span>
                                            </div>

                                            <h3 className="font-serif text-2xl font-semibold text-[var(--text)] leading-snug">
                                                {item.judul}
                                            </h3>

                                            <p className="text-[15px] text-[var(--text-secondary)] leading-[1.7]">
                                                {item.deskripsi}
                                            </p>
                                        </div>

                                        <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                                            <div className="flex items-center gap-2">
                                                <a
                                                    href={item.file_url}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="editorial-btn-secondary px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-1.5"
                                                >
                                                    {item.is_pdf ? <FileText size={13} /> : <ImageIcon size={13} />}
                                                    <span>Buka Berkas</span>
                                                </a>

                                                {item.tautan_eksternal && (
                                                    <a
                                                        href={item.tautan_eksternal}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)] hover:underline inline-flex items-center gap-1"
                                                    >
                                                        <span>Tautan</span>
                                                        <ArrowUpRight size={13} />
                                                    </a>
                                                )}
                                            </div>

                                            {isOwner && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(item)}
                                                    aria-label={`Hapus ${item.judul}`}
                                                    className="p-2 rounded-[4px] border border-red-600/30 text-red-600 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors"
                                                >
                                                    <Trash2 size={14} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            </section>
        </PublicLayout>
    );
}
