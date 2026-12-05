import { useState, FormEventHandler } from 'react';
import { Head, Link, useForm } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import { ArrowLeft, CheckCircle2, FileText, Lock, ShieldCheck } from '@/Components/Icons';

interface AngkatanOption {
    id: number;
    angkatan_fktp: number;
    angkatan_sekolah: number;
    tahun: number;
    tahun_kelulusan: number;
    label: string;
}

interface JurusanOption {
    id: number;
    kode: string;
    nama: string;
    lama_studi: number;
    label: string;
}

interface ProfilData {
    id: number;
    name: string;
    role: string;
    avatar_url?: string | null;
    no_hp?: string | null;
    is_verified: boolean;
    jabatan: string;
    divisi: string;
    kelas: string;
    jurusan: string;
    tanggal_lahir: string;
    tanggal_lahir_label: string;
    angkatan: string;
    angkatan_id: number | null;
    tahun_kelulusan?: number | null;
    keahlian: string;
    keahlian_list: string[];
    portofolios_count: number;
}

interface Props {
    profil: ProfilData;
    isOwner: boolean;
    canViewPortfolio: boolean;
    validDivisi: string[];
    validAngkatan: AngkatanOption[];
    validJurusan?: JurusanOption[];
    flash?: { success?: string; error?: string };
}

function getInitials(name: string): string {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return name.substring(0, 2).toUpperCase();
}

export default function ProfilShow({
    profil,
    isOwner,
    canViewPortfolio,
    validDivisi,
    validAngkatan,
    validJurusan = [],
    flash,
}: Props) {
    const [editing, setEditing] = useState(false);
    const [clientErrors, setClientErrors] = useState<Record<string, string>>({});

    const todayStr = new Date().toISOString().split('T')[0];

    const { data, setData, post, processing, errors } = useForm<{
        name: string;
        no_hp: string;
        kelas: string;
        jurusan: string;
        jabatan: string;
        tanggal_lahir: string;
        divisi: string;
        angkatan_id: string;
        tahun_kelulusan: string;
        keahlian: string;
        foto: File | null;
    }>({
        name: profil.name === '-' ? '' : profil.name,
        no_hp: profil.no_hp ?? '',
        kelas: profil.kelas === '-' ? '' : profil.kelas,
        jurusan: profil.jurusan === '-' ? (validJurusan[0]?.label ?? '') : profil.jurusan,
        jabatan: profil.jabatan === '-' ? '' : profil.jabatan,
        tanggal_lahir: profil.tanggal_lahir ?? '',
        divisi: profil.divisi || 'Pendidikan',
        angkatan_id: String(profil.angkatan_id ?? validAngkatan[0]?.id ?? ''),
        tahun_kelulusan: profil.tahun_kelulusan ? String(profil.tahun_kelulusan) : '',
        keahlian: profil.keahlian ?? '',
        foto: null,
    });

    const parsedSkillsCount = data.keahlian
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean).length;

    const validateClient = (): boolean => {
        const next: Record<string, string> = {};

        if (!data.name.trim() || data.name.trim().length < 3) {
            next.name = 'Nama lengkap wajib diisi (minimal 3 karakter).';
        }
        if (!data.kelas.trim()) {
            next.kelas = 'Kelas wajib diisi.';
        }
        if (!data.jurusan.trim()) {
            next.jurusan = 'Jurusan wajib diisi.';
        }
        if (!data.jabatan.trim()) {
            next.jabatan = 'Jabatan wajib diisi.';
        }
        if (!data.tanggal_lahir) {
            next.tanggal_lahir = 'Tanggal lahir wajib diisi.';
        } else if (data.tanggal_lahir > todayStr) {
            next.tanggal_lahir = 'Tanggal lahir tidak boleh di masa depan.';
        }
        if (!data.angkatan_id) {
            next.angkatan_id = 'Angkatan wajib dipilih.';
        }
        if (parsedSkillsCount < 1) {
            next.keahlian = 'Keahlian utama wajib diisi (minimal 1 item).';
        } else if (parsedSkillsCount > 5) {
            next.keahlian = 'Keahlian utama maksimal 5 item (pisahkan dengan koma).';
        }
        if (data.no_hp.trim() && !/^(\+62|62|0)8[0-9]{7,12}$/.test(data.no_hp.trim())) {
            next.no_hp = 'Format nomor HP tidak valid (contoh: 081234567890).';
        }
        if (data.foto) {
            const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
            if (!allowedTypes.includes(data.foto.type)) {
                next.foto = 'Foto profil hanya mendukung format JPG, PNG, atau WEBP.';
            } else if (data.foto.size > 2 * 1024 * 1024) {
                next.foto = 'Ukuran foto profil maksimal 2 MB.';
            }
        }

        setClientErrors(next);
        return Object.keys(next).length === 0;
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();
        if (processing || !validateClient()) return;

        post(route('profil.update-public', profil.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setEditing(false);
                setData('foto', null);
            },
        });
    };

    const skills =
        profil.keahlian_list && profil.keahlian_list.length > 0
            ? profil.keahlian_list
            : (profil.keahlian || '')
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean);

    return (
        <PublicLayout>
            <Head title={`Profil ${profil.name} - FKTP SMKN 1 Cimahi`} />

            <section className="py-12 lg:py-16 bg-[var(--bg)]">
                <div className="max-w-[960px] mx-auto px-4 sm:px-8 space-y-6">
                    <div className="flex items-center justify-between gap-4">
                        <Link
                            href="/tentang"
                            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] hover:text-[var(--btn-primary)]"
                        >
                            <ArrowLeft size={14} />
                            <span>Kembali ke Struktur Organisasi</span>
                        </Link>
                    </div>

                    {flash?.success && (
                        <div className="p-4 rounded-[4px] border border-[var(--accent)] bg-[var(--surface)] text-sm text-[var(--text)] flex items-center gap-2.5">
                            <CheckCircle2 size={16} className="text-[var(--accent)] shrink-0" />
                            <span>{flash.success}</span>
                        </div>
                    )}

                    {/* Header Card (Wikipedia Infobox Style: Foto di Tengah Atas Sendirian) */}
                    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] overflow-hidden">
                        <div className="p-6 sm:p-8 bg-[#0A1128] text-white flex flex-col items-center text-center gap-4">
                            {profil.avatar_url ? (
                                <img
                                    src={profil.avatar_url}
                                    alt={profil.name}
                                    className="w-36 h-44 rounded-[4px] object-cover border border-[#1F2B52] shrink-0"
                                />
                            ) : (
                                <div className="w-36 h-44 rounded-[4px] bg-[#1E3A8A] border border-[#39FF88]/40 text-[#39FF88] flex items-center justify-center text-4xl font-semibold shrink-0">
                                    {getInitials(profil.name)}
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-white">
                                    {profil.name || '-'}
                                </h1>
                                <p className="text-sm font-medium text-[#DCE3F5]">
                                    {profil.jabatan || '-'}
                                </p>
                                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#39FF88] block">
                                    {profil.divisi || '-'} • {profil.angkatan || '-'}
                                </span>
                            </div>

                            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                                <Link
                                    href={route('profil.portofolio', profil.id)}
                                    className="px-4 py-2.5 rounded-[4px] bg-[#39FF88] text-[#070D1F] hover:bg-white text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-2 transition-colors"
                                >
                                    {canViewPortfolio ? <FileText size={14} /> : <Lock size={14} />}
                                    <span>Lihat Portofolio ({profil.portofolios_count})</span>
                                </Link>

                                {isOwner && (
                                    <button
                                        type="button"
                                        onClick={() => setEditing(!editing)}
                                        className="px-4 py-2.5 rounded-[4px] border border-[#1F2B52] bg-[#0E1733] text-white hover:border-[#39FF88] text-xs font-semibold uppercase tracking-[0.08em] transition-colors"
                                    >
                                        {editing ? 'Batal Edit' : 'Edit Profil Saya'}
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Bio Singkat (Structured List) & Keahlian Utama */}
                        {!editing ? (
                            <div className="p-6 sm:p-8 space-y-6">
                                <div>
                                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-3">
                                        Bio Singkat
                                    </h2>
                                    <dl className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[var(--bg)] text-sm">
                                        <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                            <dt className="sm:col-span-4 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                Nama Lengkap
                                            </dt>
                                            <dd className="sm:col-span-8 text-[var(--text)] font-medium">
                                                {profil.name || '-'}
                                            </dd>
                                        </div>
                                        <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                            <dt className="sm:col-span-4 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                Kelas
                                            </dt>
                                            <dd className="sm:col-span-8 text-[var(--text)]">
                                                {profil.kelas || '-'}
                                            </dd>
                                        </div>
                                        <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                            <dt className="sm:col-span-4 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                Jurusan
                                            </dt>
                                            <dd className="sm:col-span-8 text-[var(--text)]">
                                                {profil.jurusan || '-'}
                                            </dd>
                                        </div>
                                        <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                            <dt className="sm:col-span-4 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                Jabatan
                                            </dt>
                                            <dd className="sm:col-span-8 text-[var(--text)]">
                                                {profil.jabatan || '-'}
                                            </dd>
                                        </div>
                                        <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                            <dt className="sm:col-span-4 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                Tanggal Lahir
                                            </dt>
                                            <dd className="sm:col-span-8 text-[var(--text)]">
                                                {profil.tanggal_lahir_label || '-'}
                                            </dd>
                                        </div>
                                        <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                            <dt className="sm:col-span-4 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                Angkatan
                                            </dt>
                                            <dd className="sm:col-span-8 text-[var(--text)]">
                                                {profil.angkatan || '-'}
                                            </dd>
                                        </div>
                                        <div className="px-4 py-3 grid grid-cols-1 sm:grid-cols-12 gap-1 sm:gap-4">
                                            <dt className="sm:col-span-4 text-xs font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                Tahun Kelulusan
                                            </dt>
                                            <dd className="sm:col-span-8 text-[var(--text)]">
                                                {profil.tahun_kelulusan ? String(profil.tahun_kelulusan) : '-'}
                                            </dd>
                                        </div>
                                    </dl>
                                </div>

                                <div>
                                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-3">
                                        Keahlian Utama
                                    </h2>
                                    {skills.length > 0 ? (
                                        <div className="flex flex-wrap gap-2">
                                            {skills.map((skill, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-xs font-medium text-[var(--text)]"
                                                >
                                                    {skill}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-[var(--text-secondary)]">-</p>
                                    )}
                                </div>

                                <div className="pt-4 border-t border-[var(--border)] flex items-center gap-2 text-xs text-[var(--text-secondary)]">
                                    <ShieldCheck size={15} className="text-[var(--accent)]" />
                                    <span>
                                        Portofolio hanya dapat diakses oleh akun yang sudah login dan diverifikasi oleh admin FKTP.
                                    </span>
                                </div>
                            </div>
                        ) : (
                            /* Owner-only Edit Form */
                            <form onSubmit={submit} noValidate className="p-6 sm:p-8 space-y-5">
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div>
                                        <label htmlFor="name" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Nama Lengkap *
                                        </label>
                                        <input
                                            id="name"
                                            type="text"
                                            value={data.name}
                                            onChange={(e) => setData('name', e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                        />
                                        {(clientErrors.name || errors.name) && (
                                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{clientErrors.name || errors.name}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="jabatan" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Jabatan *
                                        </label>
                                        <input
                                            id="jabatan"
                                            type="text"
                                            value={data.jabatan}
                                            onChange={(e) => setData('jabatan', e.target.value)}
                                            placeholder="Contoh: Anggota Aktif / Koordinator Media"
                                            className="w-full px-3.5 py-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                        />
                                        {(clientErrors.jabatan || errors.jabatan) && (
                                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{clientErrors.jabatan || errors.jabatan}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div>
                                        <label htmlFor="kelas" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Kelas *
                                        </label>
                                        <input
                                            id="kelas"
                                            type="text"
                                            value={data.kelas}
                                            onChange={(e) => setData('kelas', e.target.value)}
                                            placeholder="Contoh: XI PPLG 1"
                                            className="w-full px-3.5 py-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                        />
                                        {(clientErrors.kelas || errors.kelas) && (
                                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{clientErrors.kelas || errors.kelas}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="jurusan" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Jurusan *
                                        </label>
                                        <select
                                            id="jurusan"
                                            value={data.jurusan}
                                            onChange={(e) => setData('jurusan', e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                        >
                                            {!validJurusan.some((j) => j.label === data.jurusan) && data.jurusan && (
                                                <option value={data.jurusan}>{data.jurusan}</option>
                                            )}
                                            {validJurusan.map((j) => (
                                                <option key={j.id} value={j.label}>
                                                    {j.label} — {j.lama_studi} Tahun
                                                </option>
                                            ))}
                                        </select>
                                        {(clientErrors.jurusan || errors.jurusan) && (
                                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{clientErrors.jurusan || errors.jurusan}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                                    <div>
                                        <label htmlFor="tanggal_lahir" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Tanggal Lahir *
                                        </label>
                                        <input
                                            id="tanggal_lahir"
                                            type="date"
                                            max={todayStr}
                                            value={data.tanggal_lahir}
                                            onChange={(e) => setData('tanggal_lahir', e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                        />
                                        {(clientErrors.tanggal_lahir || errors.tanggal_lahir) && (
                                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{clientErrors.tanggal_lahir || errors.tanggal_lahir}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="divisi" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Divisi
                                        </label>
                                        <select
                                            id="divisi"
                                            value={data.divisi}
                                            onChange={(e) => setData('divisi', e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                        >
                                            {validDivisi.map((d) => (
                                                <option key={d} value={d}>
                                                    {d}
                                                </option>
                                            ))}
                                        </select>
                                        {errors.divisi && (
                                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{errors.divisi}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="angkatan_id" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Angkatan *
                                        </label>
                                        <select
                                            id="angkatan_id"
                                            value={data.angkatan_id}
                                            onChange={(e) => setData('angkatan_id', e.target.value)}
                                            className="w-full px-3.5 py-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                        >
                                            {validAngkatan.map((a) => (
                                                <option key={a.id} value={String(a.id)}>
                                                    {a.label} ({a.tahun})
                                                </option>
                                            ))}
                                        </select>
                                        {(clientErrors.angkatan_id || errors.angkatan_id) && (
                                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{clientErrors.angkatan_id || errors.angkatan_id}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                                    <div>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label htmlFor="keahlian" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                                Keahlian Utama * (min 1, maks 5)
                                            </label>
                                            <span className={`text-[11px] font-semibold ${parsedSkillsCount > 5 || parsedSkillsCount < 1 ? 'text-red-600 dark:text-red-400' : 'text-[var(--accent)]'}`}>
                                                {parsedSkillsCount}/5
                                            </span>
                                        </div>
                                        <input
                                            id="keahlian"
                                            type="text"
                                            value={data.keahlian}
                                            onChange={(e) => setData('keahlian', e.target.value)}
                                            placeholder="Contoh: Laravel, React, IoT, Desain UI"
                                            className="w-full px-3.5 py-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                        />
                                        <p className="text-[11px] text-[var(--text-secondary)] mt-1">
                                            Pisahkan setiap keahlian dengan tanda koma (,).
                                        </p>
                                        {(clientErrors.keahlian || errors.keahlian) && (
                                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{clientErrors.keahlian || errors.keahlian}</p>
                                        )}
                                    </div>

                                    <div>
                                        <label htmlFor="no_hp" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                            Nomor HP / WhatsApp
                                        </label>
                                        <input
                                            id="no_hp"
                                            type="text"
                                            value={data.no_hp}
                                            onChange={(e) => setData('no_hp', e.target.value)}
                                            placeholder="081234567890"
                                            className="w-full px-3.5 py-2.5 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                        />
                                        {(clientErrors.no_hp || errors.no_hp) && (
                                            <p className="text-xs text-red-600 dark:text-red-400 mt-1">{clientErrors.no_hp || errors.no_hp}</p>
                                        )}
                                    </div>
                                </div>

                                <div>
                                    <label htmlFor="foto" className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5">
                                        Foto Profil (JPG, PNG, atau WEBP — Maks 2 MB)
                                    </label>
                                    <input
                                        id="foto"
                                        type="file"
                                        accept=".jpg,.jpeg,.png,.webp"
                                        onChange={(e) => setData('foto', e.target.files?.[0] ?? null)}
                                        className="w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-2 file:px-3 file:rounded-[4px] file:border file:border-[var(--border)] file:bg-[var(--bg)] file:text-[var(--text)]"
                                    />
                                    {(clientErrors.foto || errors.foto) && (
                                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">{clientErrors.foto || errors.foto}</p>
                                    )}
                                </div>

                                <div className="pt-2 flex items-center gap-3">
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="editorial-btn-primary px-6 py-2.5 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-2 disabled:opacity-50"
                                    >
                                        <CheckCircle2 size={14} />
                                        <span>{processing ? 'Menyimpan...' : 'Simpan Perubahan'}</span>
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setEditing(false)}
                                        className="editorial-btn-secondary px-5 py-2.5 text-xs font-semibold uppercase tracking-[0.08em]"
                                    >
                                        Batal
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            </section>
        </PublicLayout>
    );
}
