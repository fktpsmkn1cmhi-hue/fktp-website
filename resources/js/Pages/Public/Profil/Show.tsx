import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import PublicLayout from '@/Layouts/PublicLayout';
import SkillTagInput from '@/Components/SkillTagInput';
import DropzoneUpload from '@/Components/DropzoneUpload';
import ProtectedPortfolioCanvas, { PortfolioBlackoutShield } from '@/Components/ProtectedPortfolioCanvas';
import { getStatusVisual } from '@/Components/ProfilPopupModal';
import { PageProps } from '@/types';
import {
    AlertCircle,
    ArrowLeft,
    ArrowRight,
    ArrowUpRight,
    CheckCircle2,
    FileText,
    Mail,
    Trash2,
    X,
} from '@/Components/Icons';

interface AngkatanOption {
    id: number;
    angkatan_fktp: number;
    angkatan_sekolah: number;
    tahun: number;
    label: string;
}

interface JurusanOption {
    id: number;
    kode: string;
    nama: string;
    lama_studi: number;
    label: string;
}

interface PortofolioPageItem {
    page: number;
    url: string;
}

interface PortofolioItem {
    id: number;
    judul: string;
    deskripsi: string;
    kategori: string;
    peran?: string | null;
    teknologi?: string | null;
    tahun?: number | null;
    tautan_eksternal?: string | null;
    tanggal_karya?: string | null;
    watermark_status?: 'processing' | 'ready' | 'failed';
    watermark_error?: string | null;
    cover_url?: string | null;
    pages?: PortofolioPageItem[];
    page_count?: number;
}

interface PendingChangeRequest {
    id: number;
    target_type: string;
    action: string;
    target_id: number | null;
    reason?: string | null;
    created_at?: string;
}

interface ProfilData {
    id: number;
    name: string;
    role: string;
    avatar_url?: string | null;
    no_hp?: string | null;
    is_verified: boolean;
    status?: string;
    status_key?: 'anggota' | 'pengurus' | 'demisioner';
    is_demisioner?: boolean;
    jabatan: string;
    divisi?: string | null;
    kelas: string;
    kelas_raw?: string;
    jurusan: string;
    tanggal_lahir: string | null;
    tanggal_lahir_label: string | null;
    tampilkan_tanggal_lahir?: boolean;
    email_kontak?: string | null;
    tampilkan_email?: boolean;
    has_email_kontak?: boolean;
    angkatan: string;
    angkatan_id?: number | null;
    tahun_kelulusan?: number | null;
    bio?: string;
    pengalaman?: string;
    keahlian: string;
    keahlian_list?: string[];
    portofolios_count: number;
}

interface Props {
    profil: ProfilData;
    portofolios?: PortofolioItem[];
    viewerWatermark?: string;
    pendingChangeRequests?: PendingChangeRequest[];
    isOwner: boolean;
    isAdmin?: boolean;
    canViewPortfolio: boolean;
    validDivisi?: string[];
    validAngkatan?: AngkatanOption[];
    validJurusan?: JurusanOption[];
}

function getInitials(name: string): string {
    return name
        .split(' ')
        .map((n) => n[0])
        .join('')
        .slice(0, 2)
        .toUpperCase();
}

const KELAS_OPTIONS = ['A', 'B', 'C'] as const;

export default function ProfilShow({
    profil,
    portofolios = [],
    viewerWatermark = 'Pengguna FKTP',
    pendingChangeRequests = [],
    isOwner,
    isAdmin = false,
    validDivisi = ['Inti', 'Pendidikan', 'Humas', 'Media'],
    validAngkatan = [],
    validJurusan = [],
}: Props) {
    const { props: pageProps } = usePage<PageProps>();
    const canEdit = isOwner || isAdmin;
    const [showEditSection, setShowEditSection] = useState<boolean>(() => {
        if (typeof window === 'undefined') return false;
        return new URLSearchParams(window.location.search).get('edit') === '1';
    });
    const [editingPortofolio, setEditingPortofolio] = useState<PortofolioItem | null>(null);
    const [avatarPreview, setAvatarPreview] = useState<string | null>(profil.avatar_url || null);
    const [previewPortfolio, setPreviewPortfolio] = useState<PortofolioItem | null>(null);
    const [previewPageIndex, setPreviewPageIndex] = useState<number>(0);
    const [contactEmail, setContactEmail] = useState<string | null>(null);
    const [contactLoading, setContactLoading] = useState(false);
    const [contactError, setContactError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const coverInputRef = useRef<HTMLInputElement>(null);

    const visual = getStatusVisual(profil.status_key, profil.jabatan);

    const handleFetchContactEmail = async (openMailto = true) => {
        if (contactEmail) {
            if (openMailto) window.location.href = `mailto:${contactEmail}`;
            return;
        }
        setContactLoading(true);
        setContactError(null);
        try {
            const res = await fetch(route('profil.kontak-email', profil.id), {
                headers: { Accept: 'application/json' },
                credentials: 'same-origin',
            });
            if (!res.ok) {
                const payload = await res.json().catch(() => ({}));
                setContactError(payload.message || 'Email kontak tidak tersedia.');
                return;
            }
            const data = await res.json();
            if (data.email) {
                setContactEmail(data.email);
                if (openMailto) window.location.href = `mailto:${data.email}`;
            }
        } catch {
            setContactError('Gagal mengambil email kontak.');
        } finally {
            setContactLoading(false);
        }
    };

    useEffect(() => {
        if (profil.has_email_kontak) {
            handleFetchContactEmail(false);
        }
    }, [profil.id, profil.has_email_kontak]);

    const profileForm = useForm<{
        name: string;
        no_hp: string;
        email_kontak: string;
        tampilkan_email: boolean;
        tampilkan_tanggal_lahir: boolean;
        kelas: string;
        jurusan: string;
        jabatan: string;
        status: string;
        tanggal_lahir: string;
        divisi: string;
        angkatan_id: string;
        tahun_kelulusan: string;
        bio: string;
        pengalaman: string;
        keahlian: string;
        reason: string;
        foto: File | null;
        hapus_foto: boolean;
    }>({
        name: profil.name === '-' ? '' : profil.name,
        no_hp: profil.no_hp || '',
        email_kontak: profil.email_kontak || '',
        tampilkan_email: profil.tampilkan_email ?? true,
        tampilkan_tanggal_lahir: profil.tampilkan_tanggal_lahir ?? true,
        kelas: profil.kelas_raw && profil.kelas_raw !== '-' ? profil.kelas_raw : 'A',
        jurusan: profil.jurusan === '-' ? validJurusan[0]?.label ?? '' : profil.jurusan,
        jabatan: profil.jabatan === '-' ? 'Anggota' : profil.jabatan,
        status: profil.status || 'aktif',
        tanggal_lahir: profil.tanggal_lahir || '',
        divisi: profil.divisi || 'Pendidikan',
        angkatan_id: profil.angkatan_id ? String(profil.angkatan_id) : validAngkatan[0]?.id ? String(validAngkatan[0].id) : '',
        tahun_kelulusan: profil.tahun_kelulusan ? String(profil.tahun_kelulusan) : '2029',
        bio: profil.bio || '',
        pengalaman: profil.pengalaman || '',
        keahlian: profil.keahlian || '',
        reason: '',
        foto: null,
        hapus_foto: false,
    });

    const portfolioForm = useForm<{
        judul: string;
        kategori: string;
        peran: string;
        teknologi: string;
        tahun: string;
        deskripsi: string;
        tautan_eksternal: string;
        reason: string;
        gambar_portofolio: File | null;
        file_portofolio: File | null;
    }>({
        judul: '',
        kategori: 'Proyek Teknologi',
        peran: '',
        teknologi: '',
        tahun: String(new Date().getFullYear()),
        deskripsi: '',
        tautan_eksternal: '',
        reason: '',
        gambar_portofolio: null,
        file_portofolio: null,
    });

    const handleAvatarChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        profileForm.setData((prev) => ({ ...prev, foto: file, hapus_foto: false }));
        if (file) {
            setAvatarPreview(URL.createObjectURL(file));
        }
    };

    const handleProfileSubmit = (e: FormEvent) => {
        e.preventDefault();
        profileForm.post(route('profil.update-public', profil.id), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                profileForm.setData('foto', null);
                profileForm.setData('reason', '');
            },
        });
    };

    const startEditPortofolio = (item: PortofolioItem) => {
        setEditingPortofolio(item);
        portfolioForm.setData({
            judul: item.judul,
            kategori: item.kategori,
            peran: item.peran || '',
            teknologi: item.teknologi || '',
            tahun: item.tahun ? String(item.tahun) : String(new Date().getFullYear()),
            deskripsi: item.deskripsi,
            tautan_eksternal: item.tautan_eksternal || '',
            reason: '',
            gambar_portofolio: null,
            file_portofolio: null,
        });
        setShowEditSection(true);
    };

    const resetPortfolioForm = () => {
        setEditingPortofolio(null);
        portfolioForm.reset();
        if (fileInputRef.current) fileInputRef.current.value = '';
        if (coverInputRef.current) coverInputRef.current.value = '';
    };

    const handlePortfolioSubmit = (e: FormEvent) => {
        e.preventDefault();
        const url = editingPortofolio
            ? route('portofolio.update', editingPortofolio.id)
            : route('profil.portofolio.store', profil.id);

        portfolioForm.post(url, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                resetPortfolioForm();
            },
        });
    };

    const handleDeletePortofolio = (item: PortofolioItem) => {
        const msg = isAdmin
            ? `Hapus permanen karya portofolio "${item.judul}"?`
            : `Ajukan permohonan penghapusan karya portofolio "${item.judul}" ke Admin?`;
        if (!confirm(msg)) return;

        router.delete(route('portofolio.destroy', item.id), {
            preserveScroll: true,
        });
    };

    const skills =
        profil.keahlian_list && profil.keahlian_list.length > 0
            ? profil.keahlian_list
            : (profil.keahlian || '')
                  .split(',')
                  .map((s) => s.trim())
                  .filter(Boolean);

    const metaLine = profil.divisi ? `${profil.divisi.toUpperCase()} • ${profil.angkatan}` : profil.angkatan;

    return (
        <PublicLayout>
            <Head title={`${profil.name} - Profil Anggota FKTP SMKN 1 Cimahi`} />
            <PortfolioBlackoutShield active={Boolean(previewPortfolio) || portofolios.length > 0} />

            <section className="py-10 lg:py-16 bg-[var(--bg)]">
                <div className="max-w-[1160px] mx-auto px-4 sm:px-8 space-y-8">
                    {/* Back Navigation */}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <Link
                            href={route('anggota.katalog')}
                            className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] hover:text-[var(--btn-primary)] transition-colors"
                        >
                            <ArrowLeft size={14} />
                            <span>Kembali ke Katalog Anggota</span>
                        </Link>

                        {canEdit && (
                            <button
                                type="button"
                                onClick={() => setShowEditSection((v) => !v)}
                                className="editorial-btn-primary px-4 py-2 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center gap-2 cursor-pointer"
                            >
                                <span>{showEditSection ? 'Tutup Edit Data Diri' : 'Edit Data Diri & Portofolio'}</span>
                            </button>
                        )}
                    </div>

                    {/* Flash Banner */}
                    {pageProps.flash?.success && (
                        <div className="p-4 rounded-[4px] border border-[var(--accent)] bg-[var(--surface)] text-sm text-[var(--text)] flex items-center gap-3">
                            <CheckCircle2 size={18} className="text-[var(--accent)] shrink-0" />
                            <span>{pageProps.flash.success}</span>
                        </div>
                    )}
                    {pageProps.flash?.error && (
                        <div className="p-4 rounded-[4px] border border-red-500 bg-[var(--surface)] text-sm text-red-600 dark:text-red-400 flex items-center gap-3">
                            <AlertCircle size={18} className="shrink-0" />
                            <span>{pageProps.flash.error}</span>
                        </div>
                    )}

                    {/* Pending Change Requests Notice */}
                    {canEdit && pendingChangeRequests.length > 0 && (
                        <div className="p-4 rounded-[4px] border border-amber-500/40 bg-amber-500/10 text-xs text-amber-800 dark:text-amber-300 space-y-1">
                            <p className="font-semibold">
                                Terdapat {pendingChangeRequests.length} pengajuan perubahan/penghapusan yang sedang menunggu persetujuan Admin:
                            </p>
                            <ul className="list-disc list-inside space-y-0.5">
                                {pendingChangeRequests.map((req) => (
                                    <li key={req.id}>
                                        {req.action === 'delete' ? 'Hapus' : 'Ubah'} {req.target_type}{' '}
                                        {req.reason ? `— ${req.reason}` : ''} ({req.created_at})
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {/* Profile Overview Card (2-column desktop) */}
                    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[6px] overflow-hidden">
                        <div className={`h-1.5 w-full ${visual.topBar}`} />
                        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
                            {/* Left: Portrait & Identity */}
                            <div className="md:col-span-4 flex flex-col items-center text-center space-y-4 md:border-r md:border-[var(--border)] md:pr-6">
                                <div className="w-44 aspect-[4/5] rounded-[6px] overflow-hidden border border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-center shadow-sm">
                                    {profil.avatar_url ? (
                                        <img
                                            src={profil.avatar_url}
                                            alt={profil.name}
                                            className="w-full h-full object-cover object-top"
                                        />
                                    ) : (
                                        <span className="font-serif text-4xl font-semibold text-[var(--btn-primary)]">
                                            {getInitials(profil.name)}
                                        </span>
                                    )}
                                </div>
                                <div className="space-y-2">
                                    <h1 className="font-serif text-3xl font-semibold text-[var(--text)] leading-tight">
                                        {profil.name}
                                    </h1>
                                    <div>
                                        <span
                                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] border text-xs font-semibold uppercase tracking-[0.06em] ${visual.badge}`}
                                        >
                                            <span className={`w-1.5 h-1.5 rounded-full ${visual.dot}`} />
                                            <span>{visual.label}</span>
                                        </span>
                                    </div>
                                    <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                        {metaLine}
                                    </p>
                                </div>
                            </div>

                            {/* Right: Bio Singkat, Bio, Pengalaman & Keahlian */}
                            <div className="md:col-span-8 space-y-6">
                                <div>
                                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-2.5">
                                        Bio Singkat
                                    </h2>
                                    <dl className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px] bg-[var(--bg)]">
                                        {[
                                            { label: 'Nama Lengkap', value: profil.name || '-' },
                                            { label: 'Kelas', value: profil.kelas || '-' },
                                            { label: 'Jurusan', value: profil.jurusan || '-' },
                                            { label: 'Jabatan', value: profil.jabatan || '-' },
                                            ...(profil.tanggal_lahir_label
                                                ? [{ label: 'Tanggal Lahir', value: profil.tanggal_lahir_label }]
                                                : []),
                                            {
                                                label: 'Tahun Kelulusan',
                                                value: profil.tahun_kelulusan ? String(profil.tahun_kelulusan) : '-',
                                            },
                                        ].map((row) => (
                                            <div key={row.label} className="px-4 py-2.5 grid grid-cols-12 gap-2 text-sm">
                                                <dt className="col-span-5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                    {row.label}
                                                </dt>
                                                <dd className="col-span-7 text-[var(--text)] font-medium">{row.value}</dd>
                                            </div>
                                        ))}
                                        {profil.has_email_kontak && (
                                            <div className="px-4 py-2.5 grid grid-cols-12 gap-2 text-sm items-center">
                                                <dt className="col-span-5 text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                    Email Kontak
                                                </dt>
                                                <dd className="col-span-7 flex flex-wrap items-center gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => handleFetchContactEmail(true)}
                                                        disabled={contactLoading}
                                                        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[4px] border border-[var(--btn-primary)] bg-[var(--btn-primary)]/10 text-[var(--btn-primary)] hover:bg-[var(--btn-primary)] hover:text-[var(--btn-primary-text)] text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                                                    >
                                                        <Mail size={13} />
                                                        <span>{contactLoading ? 'Memuat...' : 'Hubungi'}</span>
                                                    </button>
                                                    {contactEmail && (
                                                        <a
                                                            href={`mailto:${contactEmail}`}
                                                            className="text-xs text-[var(--text-secondary)] hover:underline break-all"
                                                        >
                                                            {contactEmail}
                                                        </a>
                                                    )}
                                                    {contactError && (
                                                        <span className="text-xs text-red-500">{contactError}</span>
                                                    )}
                                                </dd>
                                            </div>
                                        )}
                                    </dl>
                                </div>

                                <div className="space-y-1.5">
                                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                        Bio / Tentang Saya
                                    </h2>
                                    <p className="text-sm text-[var(--text)] leading-relaxed whitespace-pre-line">
                                        {profil.bio ? profil.bio : <span className="text-[var(--text-secondary)] italic">Belum diisi.</span>}
                                    </p>
                                </div>

                                <div className="space-y-1.5">
                                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                        Pengalaman Organisasi / Proyek / Lomba
                                    </h2>
                                    <p className="text-sm text-[var(--text)] leading-relaxed whitespace-pre-line">
                                        {profil.pengalaman ? (
                                            profil.pengalaman
                                        ) : (
                                            <span className="text-[var(--text-secondary)] italic">Belum diisi.</span>
                                        )}
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <h2 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)]">
                                        Keahlian Utama
                                    </h2>
                                    {skills.length > 0 ? (
                                        <div className="flex flex-wrap gap-2">
                                            {skills.map((sk, idx) => (
                                                <span
                                                    key={idx}
                                                    className="px-3 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-xs font-medium text-[var(--text)]"
                                                >
                                                    {sk}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <p className="text-sm text-[var(--text-secondary)]">-</p>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Edit Data Diri & Upload Portofolio Section */}
                    {canEdit && showEditSection && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            {/* Form Edit Data Diri */}
                            <form
                                onSubmit={handleProfileSubmit}
                                className="lg:col-span-6 bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-6 space-y-4"
                            >
                                <div className="border-b border-[var(--border)] pb-3">
                                    <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                        Edit Data Diri &amp; Keahlian
                                    </h2>
                                    {!isAdmin && (
                                        <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                                            Perubahan data diri &amp; keahlian akan dikirim sebagai pengajuan izin ke Admin sebelum tampil di web. Jabatan, status, divisi, dan angkatan hanya bisa diubah oleh Admin.
                                        </p>
                                    )}
                                </div>

                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-20 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] overflow-hidden flex items-center justify-center shrink-0">
                                        {avatarPreview ? (
                                            <img src={avatarPreview} alt="Preview" className="w-full h-full object-cover object-top" />
                                        ) : (
                                            <span className="text-xs text-[var(--text-secondary)]">Foto</span>
                                        )}
                                    </div>
                                    <div className="flex-1 space-y-2">
                                        {Object.keys(profileForm.errors).length > 0 && (
                                            <div className="p-2.5 rounded-[4px] border border-red-500/40 bg-red-500/10 text-xs text-red-500">
                                                Periksa kolom berikut: {Object.values(profileForm.errors).join(' ')}
                                            </div>
                                        )}
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)]">
                                            Foto Profil (JPG/PNG/WEBP, maks 2 MB)
                                        </label>
                                        <input
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={handleAvatarChange}
                                            className="w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-3 file:rounded-[4px] file:border file:border-[var(--border)] file:bg-[var(--bg)] file:text-[var(--text)]"
                                        />
                                        {avatarPreview && (
                                            <button
                                                type="button"
                                                onClick={() => {
                                                    profileForm.setData((prev) => ({ ...prev, foto: null, hapus_foto: true }));
                                                    setAvatarPreview(null);
                                                }}
                                                className="text-xs font-semibold text-red-500 hover:underline"
                                            >
                                                Hapus Foto
                                            </button>
                                        )}
                                        {profileForm.errors.foto && (
                                            <p className="text-xs text-red-500 mt-1">{profileForm.errors.foto}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                            Nama Lengkap *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={profileForm.data.name}
                                            onChange={(e) => profileForm.setData('name', e.target.value)}
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        />
                                        {profileForm.errors.name && <p className="text-xs text-red-500 mt-1">{profileForm.errors.name}</p>}
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                            Tanggal Lahir *
                                        </label>
                                        <input
                                            type="date"
                                            required
                                            value={profileForm.data.tanggal_lahir}
                                            onChange={(e) => profileForm.setData('tanggal_lahir', e.target.value)}
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        />
                                        {profileForm.errors.tanggal_lahir && (
                                            <p className="text-xs text-red-500 mt-1">{profileForm.errors.tanggal_lahir}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                            Jurusan *
                                        </label>
                                        <select
                                            required
                                            value={profileForm.data.jurusan}
                                            onChange={(e) => profileForm.setData('jurusan', e.target.value)}
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        >
                                            {validJurusan.map((j) => (
                                                <option key={j.id} value={j.label}>
                                                    {j.label}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                            Kelas *
                                        </label>
                                        <select
                                            required
                                            value={profileForm.data.kelas}
                                            onChange={(e) => profileForm.setData('kelas', e.target.value)}
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        >
                                            {!KELAS_OPTIONS.includes(profileForm.data.kelas as (typeof KELAS_OPTIONS)[number]) &&
                                                profileForm.data.kelas && (
                                                    <option value={profileForm.data.kelas}>{profileForm.data.kelas}</option>
                                                )}
                                            {KELAS_OPTIONS.map((k) => (
                                                <option key={k} value={k}>
                                                    Kelas {k}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                            Tahun Kelulusan
                                        </label>
                                        <input
                                            type="number"
                                            min={2026}
                                            max={2110}
                                            value={profileForm.data.tahun_kelulusan}
                                            onChange={(e) => profileForm.setData('tahun_kelulusan', e.target.value)}
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        />
                                    </div>
                                </div>

                                {/* Email Kontak & Saklar Privasi */}
                                <div className="p-3.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] space-y-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                            Email Kontak (boleh berbeda dari email login)
                                        </label>
                                        <input
                                            type="email"
                                            value={profileForm.data.email_kontak}
                                            onChange={(e) => profileForm.setData('email_kontak', e.target.value)}
                                            placeholder="nama@email.com"
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        />
                                        {profileForm.errors.email_kontak && (
                                            <p className="text-xs text-red-500 mt-1">{profileForm.errors.email_kontak}</p>
                                        )}
                                    </div>
                                    <div className="flex flex-col sm:flex-row gap-4 pt-1">
                                        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text)] cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={profileForm.data.tampilkan_email}
                                                onChange={(e) => profileForm.setData('tampilkan_email', e.target.checked)}
                                                className="rounded border-[var(--border)] text-[var(--btn-primary)]"
                                            />
                                            <span>Tampilkan email kontak</span>
                                        </label>
                                        <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text)] cursor-pointer">
                                            <input
                                                type="checkbox"
                                                checked={profileForm.data.tampilkan_tanggal_lahir}
                                                onChange={(e) =>
                                                    profileForm.setData('tampilkan_tanggal_lahir', e.target.checked)
                                                }
                                                className="rounded border-[var(--border)] text-[var(--btn-primary)]"
                                            />
                                            <span>Tampilkan tanggal lahir</span>
                                        </label>
                                    </div>
                                </div>

                                {isAdmin && (
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)]">
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                                Jabatan (Khusus Admin) *
                                            </label>
                                            <input
                                                type="text"
                                                required
                                                value={profileForm.data.jabatan}
                                                onChange={(e) => profileForm.setData('jabatan', e.target.value)}
                                                className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                            />
                                            {profileForm.errors.jabatan && (
                                                <p className="text-xs text-red-500 mt-1">{profileForm.errors.jabatan}</p>
                                            )}
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                                Status (Khusus Admin)
                                            </label>
                                            <select
                                                value={profileForm.data.status}
                                                onChange={(e) => profileForm.setData('status', e.target.value)}
                                                className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                            >
                                                <option value="aktif">Aktif</option>
                                                <option value="pasif">Pasif</option>
                                                <option value="lengser">Demisioner (Lengser)</option>
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                                Divisi (Khusus Admin)
                                            </label>
                                            <select
                                                value={profileForm.data.divisi}
                                                onChange={(e) => profileForm.setData('divisi', e.target.value)}
                                                className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                            >
                                                {validDivisi.map((d) => (
                                                    <option key={d} value={d}>
                                                        {d}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                        <div>
                                            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                                Angkatan (Khusus Admin) *
                                            </label>
                                            <select
                                                required
                                                value={profileForm.data.angkatan_id}
                                                onChange={(e) => profileForm.setData('angkatan_id', e.target.value)}
                                                className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                            >
                                                {validAngkatan.map((a) => (
                                                    <option key={a.id} value={String(a.id)}>
                                                        {a.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                        Keahlian Utama (1–5 keahlian) *
                                    </label>
                                    <SkillTagInput
                                        value={profileForm.data.keahlian}
                                        onChange={(csv) => profileForm.setData('keahlian', csv)}
                                        minTags={1}
                                        maxTags={5}
                                        hasError={Boolean(profileForm.errors.keahlian)}
                                    />
                                    {profileForm.errors.keahlian && (
                                        <p className="text-xs text-red-500 mt-1">{profileForm.errors.keahlian}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                        Bio / Tentang Saya
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={profileForm.data.bio}
                                        onChange={(e) => profileForm.setData('bio', e.target.value)}
                                        placeholder="Ceritakan singkat minat teknologi dan fokus karya Anda..."
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    />
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                        Pengalaman Organisasi / Proyek / Lomba
                                    </label>
                                    <textarea
                                        rows={3}
                                        value={profileForm.data.pengalaman}
                                        onChange={(e) => profileForm.setData('pengalaman', e.target.value)}
                                        placeholder="Tuliskan pengalaman lomba, magang, proyek, atau kepanitiaan..."
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    />
                                </div>

                                <button
                                    type="submit"
                                    disabled={profileForm.processing}
                                    className="w-full editorial-btn-primary py-2.5 text-xs font-semibold uppercase tracking-[0.08em] disabled:opacity-50"
                                >
                                    {profileForm.processing
                                        ? 'Menyimpan...'
                                        : isAdmin
                                        ? 'Simpan Perubahan Profil'
                                        : 'Ajukan Perubahan Profil ke Admin'}
                                </button>
                            </form>

                            {/* Form Tambah / Edit Portofolio */}
                            <form
                                onSubmit={handlePortfolioSubmit}
                                className="lg:col-span-6 bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-6 space-y-4"
                            >
                                <div className="border-b border-[var(--border)] pb-3 flex items-center justify-between gap-2">
                                    <div>
                                        <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                            {editingPortofolio ? 'Edit Karya Portofolio' : 'Tambah Karya Portofolio'}
                                        </h2>
                                        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                            {editingPortofolio && !isAdmin
                                                ? 'Perubahan portofolio memerlukan persetujuan Admin.'
                                                : 'Unggah file PDF/JPG/PNG/WEBP (maks 5 MB) dan/atau tautan proyek.'}
                                        </p>
                                    </div>
                                    {editingPortofolio && (
                                        <button
                                            type="button"
                                            onClick={resetPortfolioForm}
                                            className="text-xs text-red-500 hover:underline"
                                        >
                                            Batal Edit
                                        </button>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                            Judul Proyek / Karya *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={portfolioForm.data.judul}
                                            onChange={(e) => portfolioForm.setData('judul', e.target.value)}
                                            placeholder="Contoh: Aplikasi Monitoring IoT Hidroponik"
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        />
                                        {portfolioForm.errors.judul && (
                                            <p className="text-xs text-red-500 mt-1">{portfolioForm.errors.judul}</p>
                                        )}
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                            Kategori *
                                        </label>
                                        <input
                                            type="text"
                                            required
                                            value={portfolioForm.data.kategori}
                                            onChange={(e) => portfolioForm.setData('kategori', e.target.value)}
                                            placeholder="Web / Mobile / IoT / Desain"
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        />
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                            Peran
                                        </label>
                                        <input
                                            type="text"
                                            value={portfolioForm.data.peran}
                                            onChange={(e) => portfolioForm.setData('peran', e.target.value)}
                                            placeholder="Full-Stack Dev"
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                            Teknologi (pisahkan koma)
                                        </label>
                                        <input
                                            type="text"
                                            value={portfolioForm.data.teknologi}
                                            onChange={(e) => portfolioForm.setData('teknologi', e.target.value)}
                                            placeholder="Laravel, React, ESP32"
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                            Tahun
                                        </label>
                                        <input
                                            type="number"
                                            min={2000}
                                            max={2100}
                                            value={portfolioForm.data.tahun}
                                            onChange={(e) => portfolioForm.setData('tahun', e.target.value)}
                                            className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                        Deskripsi Proyek *
                                    </label>
                                    <textarea
                                        rows={3}
                                        required
                                        value={portfolioForm.data.deskripsi}
                                        onChange={(e) => portfolioForm.setData('deskripsi', e.target.value)}
                                        placeholder="Jelaskan masalah yang diselesaikan, fitur utama, dan hasil proyek..."
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    />
                                    {portfolioForm.errors.deskripsi && (
                                        <p className="text-xs text-red-500 mt-1">{portfolioForm.errors.deskripsi}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1">
                                        Tautan Proyek / GitHub / Demo (Opsional)
                                    </label>
                                    <input
                                        type="url"
                                        value={portfolioForm.data.tautan_eksternal}
                                        onChange={(e) => portfolioForm.setData('tautan_eksternal', e.target.value)}
                                        placeholder="https://github.com/... atau https://demo..."
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)]"
                                    />
                                    {portfolioForm.errors.tautan_eksternal && (
                                        <p className="text-xs text-red-500 mt-1">{portfolioForm.errors.tautan_eksternal}</p>
                                    )}
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <DropzoneUpload
                                        id="portfolio-cover-dropzone"
                                        label="Gambar Pratinjau (JPG/PNG/WEBP, maks 5 MB)"
                                        accept="image/jpeg,image/png,image/webp"
                                        hint="Otomatis diberi watermark logo FKTP di server"
                                        file={portfolioForm.data.gambar_portofolio}
                                        onFileChange={(f) => portfolioForm.setData('gambar_portofolio', f)}
                                        progress={portfolioForm.progress?.percentage ?? null}
                                        error={portfolioForm.errors.gambar_portofolio}
                                    />
                                    <DropzoneUpload
                                        id="portfolio-file-dropzone"
                                        label="Berkas Portofolio (PDF/JPG/PNG/WEBP, maks 5 MB)"
                                        accept=".pdf,image/jpeg,image/png,image/webp"
                                        hint="PDF dikonversi menjadi gambar per halaman ber-watermark"
                                        file={portfolioForm.data.file_portofolio}
                                        onFileChange={(f) => portfolioForm.setData('file_portofolio', f)}
                                        progress={portfolioForm.progress?.percentage ?? null}
                                        error={portfolioForm.errors.file_portofolio}
                                    />
                                </div>

                                {editingPortofolio &&
                                    editingPortofolio.watermark_status === 'ready' &&
                                    (editingPortofolio.cover_url || editingPortofolio.pages?.[0]?.url) && (
                                        <div className="space-y-1.5">
                                            <span className="block text-[11px] font-semibold uppercase tracking-[0.06em] text-[var(--text-secondary)]">
                                                Pratinjau Saat Ini (Ber-Watermark FKTP)
                                            </span>
                                            <div className="rounded-[4px] overflow-hidden border border-[var(--border)]">
                                                <ProtectedPortfolioCanvas
                                                    src={editingPortofolio.cover_url || editingPortofolio.pages?.[0]?.url || ''}
                                                    alt={editingPortofolio.judul}
                                                    viewerLabel={viewerWatermark}
                                                    maxHeightClass="max-h-48"
                                                />
                                            </div>
                                        </div>
                                    )}

                                {/* Upload Progress Bar */}
                                {portfolioForm.progress && (
                                    <div className="space-y-1">
                                        <div className="flex justify-between text-[11px] text-[var(--text-secondary)]">
                                            <span>Mengunggah berkas...</span>
                                            <span>{portfolioForm.progress.percentage}%</span>
                                        </div>
                                        <div className="w-full h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                                            <div
                                                className="h-full bg-[var(--btn-primary)] transition-all"
                                                style={{ width: `${portfolioForm.progress.percentage}%` }}
                                            />
                                        </div>
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={portfolioForm.processing}
                                    className="w-full editorial-btn-primary py-2.5 text-xs font-semibold uppercase tracking-[0.08em] inline-flex items-center justify-center gap-2 disabled:opacity-50"
                                >
                                    <span>
                                        {portfolioForm.processing
                                            ? 'Menyimpan...'
                                            : editingPortofolio
                                            ? isAdmin
                                                ? 'Simpan Perubahan Portofolio'
                                                : 'Ajukan Perubahan Portofolio'
                                            : '+ Tambahkan Portofolio'}
                                    </span>
                                </button>
                            </form>
                        </div>
                    )}

                    {/* Galeri Portofolio */}
                    <div className="space-y-4 protected-portfolio-area">
                        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
                            <div>
                                <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--accent)]">
                                    Karya &amp; Proyek
                                </span>
                                <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--text)]">
                                    Galeri Portofolio ({portofolios.length})
                                </h2>
                            </div>
                        </div>

                        {portofolios.length === 0 ? (
                            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[6px] p-10 text-center space-y-2">
                                <p className="font-serif text-xl font-semibold text-[var(--text)]">
                                    Belum ada karya portofolio
                                </p>
                                <p className="text-sm text-[var(--text-secondary)]">
                                    {canEdit
                                        ? 'Klik tombol "Edit Data Diri & Portofolio" di atas untuk menambahkan karya pertama Anda.'
                                        : 'Anggota ini belum mengunggah karya portofolio.'}
                                </p>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                {portofolios.map((item) => {
                                    const techList = (item.teknologi || '')
                                        .split(',')
                                        .map((t) => t.trim())
                                        .filter(Boolean);
                                    const previewSrc =
                                        item.watermark_status === 'ready'
                                            ? item.cover_url || item.pages?.[0]?.url || null
                                            : null;
                                    const totalPages = item.pages?.length ?? 0;

                                    return (
                                        <article
                                            key={item.id}
                                            className="bg-[var(--surface)] border border-[var(--border)] rounded-[6px] overflow-hidden flex flex-col"
                                        >
                                            {item.watermark_status === 'processing' ? (
                                                <div className="h-44 w-full bg-[var(--surface-alt)] border-b border-[var(--border)] flex flex-col items-center justify-center gap-2 p-4 text-center">
                                                    <span className="px-2.5 py-1 rounded-[4px] bg-amber-500/15 border border-amber-500/40 text-amber-600 dark:text-amber-300 text-xs font-semibold">
                                                        Sedang diproses
                                                    </span>
                                                    <span className="text-[11px] text-[var(--text-secondary)]">
                                                        Watermark FKTP sedang dibuat di server...
                                                    </span>
                                                </div>
                                            ) : item.watermark_status === 'failed' ? (
                                                <div className="h-44 w-full bg-red-500/5 border-b border-[var(--border)] flex flex-col items-center justify-center gap-1.5 p-4 text-center">
                                                    <span className="px-2.5 py-1 rounded-[4px] bg-red-500/15 border border-red-500/40 text-red-600 dark:text-red-300 text-xs font-semibold">
                                                        Watermark gagal dibuat
                                                    </span>
                                                    <span className="text-[11px] text-[var(--text-secondary)]">
                                                        Karya tidak ditampilkan sampai watermark berhasil dibuat.
                                                    </span>
                                                </div>
                                            ) : previewSrc ? (
                                                <div
                                                    role="button"
                                                    tabIndex={0}
                                                    onClick={() => {
                                                        setPreviewPortfolio(item);
                                                        setPreviewPageIndex(0);
                                                    }}
                                                    onKeyDown={(e) => {
                                                        if (e.key === 'Enter' || e.key === ' ') {
                                                            e.preventDefault();
                                                            setPreviewPortfolio(item);
                                                            setPreviewPageIndex(0);
                                                        }
                                                    }}
                                                    className="border-b border-[var(--border)] cursor-pointer"
                                                >
                                                    <ProtectedPortfolioCanvas
                                                        src={previewSrc}
                                                        alt={item.judul}
                                                        viewerLabel={viewerWatermark}
                                                        maxHeightClass="max-h-48"
                                                    />
                                                </div>
                                            ) : (
                                                <div className="h-32 w-full bg-[var(--surface-alt)] border-b border-[var(--border)] flex items-center justify-center text-[var(--text-secondary)]">
                                                    <FileText size={32} />
                                                </div>
                                            )}

                                            <div className="p-5 flex flex-col flex-1 space-y-3">
                                                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                                    <span className="px-2 py-0.5 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] font-semibold uppercase tracking-[0.06em] text-[var(--btn-primary)]">
                                                        {item.kategori}
                                                    </span>
                                                    <div className="flex items-center gap-2">
                                                        {totalPages > 1 && (
                                                            <span className="font-mono text-[10px] text-[var(--text-secondary)]">
                                                                {totalPages} hal.
                                                            </span>
                                                        )}
                                                        {item.tahun && (
                                                            <span className="font-mono text-[var(--text-secondary)]">{item.tahun}</span>
                                                        )}
                                                    </div>
                                                </div>

                                                <div>
                                                    <h3 className="font-serif text-xl font-semibold text-[var(--text)] leading-snug">
                                                        {item.judul}
                                                    </h3>
                                                    {item.peran && (
                                                        <p className="text-xs font-medium text-[var(--accent)] mt-0.5">
                                                            Peran: {item.peran}
                                                        </p>
                                                    )}
                                                </div>

                                                <p className="text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-3 flex-1">
                                                    {item.deskripsi}
                                                </p>

                                                {techList.length > 0 && (
                                                    <div className="flex flex-wrap gap-1.5">
                                                        {techList.map((tech, idx) => (
                                                            <span
                                                                key={idx}
                                                                className="px-2 py-0.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[11px] text-[var(--text)]"
                                                            >
                                                                {tech}
                                                            </span>
                                                        ))}
                                                    </div>
                                                )}

                                                <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                                                    <div className="flex items-center gap-3">
                                                        {item.watermark_status === 'ready' && (previewSrc || totalPages > 0) && (
                                                            <button
                                                                type="button"
                                                                onClick={() => {
                                                                    setPreviewPortfolio(item);
                                                                    setPreviewPageIndex(0);
                                                                }}
                                                                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--btn-primary)] hover:underline cursor-pointer"
                                                            >
                                                                <FileText size={13} />
                                                                <span>Lihat Karya</span>
                                                            </button>
                                                        )}
                                                        {item.tautan_eksternal && (
                                                            <a
                                                                href={item.tautan_eksternal}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline"
                                                            >
                                                                <span>Tautan</span>
                                                                <ArrowUpRight size={13} />
                                                            </a>
                                                        )}
                                                    </div>

                                                    {canEdit && (
                                                        <div className="flex items-center gap-2">
                                                            <button
                                                                type="button"
                                                                onClick={() => startEditPortofolio(item)}
                                                                className="px-2 py-1 rounded-[4px] border border-[var(--border)] text-[11px] font-semibold text-[var(--text-secondary)] hover:text-[var(--btn-primary)] cursor-pointer"
                                                                title={isAdmin ? 'Edit portofolio' : 'Ajukan edit portofolio'}
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDeletePortofolio(item)}
                                                                className="p-1.5 rounded-[4px] border border-[var(--border)] text-[var(--text-secondary)] hover:text-red-500 cursor-pointer"
                                                                title={isAdmin ? 'Hapus portofolio' : 'Ajukan hapus portofolio'}
                                                            >
                                                                <Trash2 size={13} />
                                                            </button>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </article>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* Lightbox Preview Modal (Protected Canvas + Multi-Page PDF Support) */}
            {previewPortfolio && (() => {
                const modalSlides =
                    previewPortfolio.pages && previewPortfolio.pages.length > 0
                        ? previewPortfolio.pages
                        : previewPortfolio.cover_url
                        ? [{ page: 1, url: previewPortfolio.cover_url }]
                        : [];
                const activeSlide = modalSlides[previewPageIndex] ?? modalSlides[0] ?? null;

                return (
                    <div
                        className="fixed inset-0 z-[9999] bg-[#0A1128]/85 flex items-center justify-center p-4 protected-portfolio-area"
                        onClick={() => setPreviewPortfolio(null)}
                    >
                        <div
                            className="relative max-w-4xl w-full bg-[var(--surface)] border border-[var(--border)] rounded-[6px] overflow-hidden flex flex-col max-h-[92vh]"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <div className="px-5 py-3 border-b border-[var(--border)] flex items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <h3 className="font-serif text-lg font-semibold text-[var(--text)] truncate">
                                        {previewPortfolio.judul}
                                    </h3>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setPreviewPortfolio(null)}
                                    className="p-1 text-[var(--text-secondary)] hover:text-[var(--text)] cursor-pointer"
                                    aria-label="Tutup pratinjau"
                                >
                                    <X size={18} />
                                </button>
                            </div>
                            <div className="p-4 flex-1 overflow-y-auto bg-[var(--bg)]">
                                {activeSlide ? (
                                    <ProtectedPortfolioCanvas
                                        key={`${previewPortfolio.id}-${activeSlide.page}`}
                                        src={activeSlide.url}
                                        alt={`${previewPortfolio.judul} - Halaman ${activeSlide.page}`}
                                        viewerLabel={viewerWatermark}
                                        maxHeightClass="max-h-[70vh]"
                                    />
                                ) : (
                                    <p className="text-center text-sm text-[var(--text-secondary)] py-10">
                                        Pratinjau tidak tersedia.
                                    </p>
                                )}
                            </div>
                            {modalSlides.length > 1 && (
                                <div className="px-5 py-3 border-t border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-between">
                                    <button
                                        type="button"
                                        disabled={previewPageIndex <= 0}
                                        onClick={() => setPreviewPageIndex((p) => Math.max(0, p - 1))}
                                        className="editorial-btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                                    >
                                        <ArrowLeft size={13} />
                                        <span>Halaman Sebelumnya</span>
                                    </button>
                                    <span className="font-mono text-xs text-[var(--text-secondary)]">
                                        Halaman {previewPageIndex + 1} / {modalSlides.length}
                                    </span>
                                    <button
                                        type="button"
                                        disabled={previewPageIndex >= modalSlides.length - 1}
                                        onClick={() =>
                                            setPreviewPageIndex((p) => Math.min(modalSlides.length - 1, p + 1))
                                        }
                                        className="editorial-btn-secondary px-3 py-1.5 text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-40 cursor-pointer"
                                    >
                                        <span>Halaman Berikutnya</span>
                                        <ArrowRight size={13} />
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>
                );
            })()}
        </PublicLayout>
    );
}
