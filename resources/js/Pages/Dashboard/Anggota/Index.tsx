import { useState, useEffect, useRef, FormEvent } from 'react';
import { Head, Link, router, usePage, useForm } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import PasswordInput from '@/Components/PasswordInput';
import { PageProps } from '@/types';

const ANGKATAN_FKTP_CHOICES = Array.from({ length: 20 }, (_, i) => i + 1);
const ANGKATAN_SEKOLAH_CHOICES = Array.from({ length: 25 }, (_, i) => 51 + i);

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

interface AnggotaProfile {
    id: number;
    kelas: string | null;
    jurusan: string | null;
    angkatan: string | null;
    angkatan_fktp?: number | null;
    angkatan_sekolah?: number | null;
    tahun_angkatan?: number | null;
    tahun_kelulusan?: number | null;
    status: string;
    jabatan: string | null;
    divisi: string | null;
    minat_bakat: string | null;
}

interface UserItem {
    id: number;
    name: string;
    username?: string | null;
    email: string;
    no_hp?: string | null;
    avatar_url?: string | null;
    role: string | { value: string };
    created_at: string;
    deleted_at?: string | null;
    anggota_profile?: AnggotaProfile | null;
}

interface PaginatedData<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from?: number | null;
    to?: number | null;
}

interface Props {
    anggotaList: PaginatedData<UserItem>;
    stats: {
        total_anggota: number;
        total_pengurus: number;
        total_mentor: number;
        total_keseluruhan: number;
    };
    filters: {
        role?: string;
        divisi?: string;
        search?: string;
        sort?: string;
    };
    canManage?: boolean;
    canExport?: boolean;
    showTrash?: boolean;
    trashCount?: number;
    angkatanOptions?: AngkatanOption[];
    jurusanOptions?: JurusanOption[];
}

export default function AnggotaIndex({
    anggotaList,
    stats,
    filters = {},
    canManage = false,
    canExport = false,
    showTrash = false,
    trashCount = 0,
    angkatanOptions = [],
    jurusanOptions = [],
}: Props) {
    const { props: pageProps, url } = usePage<PageProps>();
    const isAdmin = pageProps.auth?.user?.role === 'admin';
    const isAuthorized = Boolean(canManage);

    const resolveTabFromUrl = (currentUrl: string): 'anggota' | 'jurusan' => {
        if (isAuthorized && currentUrl.includes('tab=jurusan')) return 'jurusan';
        return 'anggota';
    };

    const [activeSection, setActiveSection] = useState<'anggota' | 'jurusan'>(
        resolveTabFromUrl(url)
    );
    const [editingJurusan, setEditingJurusan] = useState<JurusanOption | null>(null);
    const [deletingJurusanId, setDeletingJurusanId] = useState<number | null>(null);

    useEffect(() => {
        setActiveSection(resolveTabFromUrl(url));
    }, [url]);

    const jurusanForm = useForm({
        kode: '',
        nama: '',
        lama_studi: '3',
    });

    const handleSubmitJurusan = (e: FormEvent) => {
        e.preventDefault();
        if (jurusanForm.processing) return;

        if (editingJurusan) {
            jurusanForm.post(route('admin.jurusan.update', editingJurusan.id), {
                preserveScroll: true,
                onSuccess: () => {
                    setEditingJurusan(null);
                    jurusanForm.reset();
                },
            });
        } else {
            jurusanForm.post(route('admin.jurusan.store'), {
                preserveScroll: true,
                onSuccess: () => jurusanForm.reset(),
            });
        }
    };

    const startEditJurusan = (item: JurusanOption) => {
        setEditingJurusan(item);
        jurusanForm.setData({
            kode: item.kode,
            nama: item.nama,
            lama_studi: String(item.lama_studi),
        });
        jurusanForm.clearErrors();
    };

    const handleDeleteJurusan = (item: JurusanOption) => {
        if (deletingJurusanId !== null) return;
        if (!confirm(`Hapus jurusan ${item.label}?`)) return;

        setDeletingJurusanId(item.id);
        router.delete(route('admin.jurusan.destroy', item.id), {
            preserveScroll: true,
            onFinish: () => setDeletingJurusanId(null),
        });
    };

    const defaultJurusanLabel = jurusanOptions[0]?.label ?? '';
    const KELAS_OPTIONS = ['A', 'B', 'C'] as const;
    const getJurusanKode = (jurLabel?: string | null): string => {
        if (!jurLabel) return '';
        const found = jurusanOptions.find((j) => j.label === jurLabel || j.nama === jurLabel || j.kode === jurLabel);
        if (found?.kode) return found.kode;
        const match = jurLabel.match(/\(([^)]+)\)\s*$/);
        return match ? match[1].trim() : '';
    };
    const computeKelulusanByJurusan = (jurLabel: string): string => {
        const jur = jurusanOptions.find((j) => j.label === jurLabel || j.nama === jurLabel || j.kode === jurLabel);
        const duration = jur?.lama_studi ?? 3;
        return String(2026 + duration);
    };

    const [search, setSearch] = useState(filters.search || '');
    const [roleFilter, setRoleFilter] = useState(filters.role || '');
    const [divisiFilter, setDivisiFilter] = useState(filters.divisi || '');
    const [sortFilter, setSortFilter] = useState(filters.sort || 'latest');

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [editingItem, setEditingItem] = useState<UserItem | null>(null);

    const [createPhotoPreview, setCreatePhotoPreview] = useState<string | null>(null);
    const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null);
    const createPhotoRef = useRef<HTMLInputElement>(null);
    const editPhotoRef = useRef<HTMLInputElement>(null);

    const createForm = useForm<{
        name: string;
        email: string;
        username: string;
        no_hp: string;
        angkatan_fktp: string;
        angkatan_sekolah: string;
        kelas: string;
        jurusan: string;
        tahun_kelulusan: string;
        password: string;
        foto: File | null;
    }>({
        name: '',
        email: '',
        username: '',
        no_hp: '',
        angkatan_fktp: '',
        angkatan_sekolah: '51',
        kelas: 'A',
        jurusan: defaultJurusanLabel,
        tahun_kelulusan: computeKelulusanByJurusan(defaultJurusanLabel),
        password: '',
        foto: null,
    });

    const editForm = useForm<{
        name: string;
        email: string;
        no_hp: string;
        angkatan_fktp: string;
        angkatan_sekolah: string;
        kelas: string;
        jurusan: string;
        tahun_kelulusan: string;
        password: string;
        foto: File | null;
        hapus_foto: boolean;
    }>({
        name: '',
        email: '',
        no_hp: '',
        angkatan_fktp: '',
        angkatan_sekolah: '51',
        kelas: 'A',
        jurusan: defaultJurusanLabel,
        tahun_kelulusan: computeKelulusanByJurusan(defaultJurusanLabel),
        password: '',
        foto: null,
        hapus_foto: false,
    });

    const importForm = useForm<{ file: File | null }>({
        file: null,
    });

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post(route('dashboard.anggota.store'), {
            forceFormData: true,
            onSuccess: () => {
                setShowCreateModal(false);
                createForm.reset();
                setCreatePhotoPreview(null);
                if (createPhotoRef.current) createPhotoRef.current.value = '';
            },
        });
    };

    const handleImportSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        importForm.post(route('dashboard.anggota.import'), {
            forceFormData: true,
            onSuccess: () => {
                setShowImportModal(false);
                importForm.reset();
            },
        });
    };

    const handleOpenEdit = (user: UserItem) => {
        setEditingItem(user);
        const currentJurusan = user.anggota_profile?.jurusan || defaultJurusanLabel;
        editForm.setData({
            name: user.name,
            email: user.email || '',
            no_hp: user.no_hp || '',
            angkatan_fktp: user.anggota_profile?.angkatan_fktp ? String(user.anggota_profile.angkatan_fktp) : '',
            angkatan_sekolah: String(Math.max(51, user.anggota_profile?.angkatan_sekolah ?? 51)),
            kelas: user.anggota_profile?.kelas && user.anggota_profile.kelas !== '-' ? user.anggota_profile.kelas : 'A',
            jurusan: currentJurusan,
            tahun_kelulusan: user.anggota_profile?.tahun_kelulusan
                ? String(user.anggota_profile.tahun_kelulusan)
                : computeKelulusanByJurusan(currentJurusan),
            password: '',
            foto: null,
            hapus_foto: false,
        });
        setEditPhotoPreview(user.avatar_url || null);
        if (editPhotoRef.current) editPhotoRef.current.value = '';
        setShowEditModal(true);
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem) return;

        editForm.post(route('dashboard.anggota.update', editingItem.id), {
            forceFormData: true,
            onSuccess: () => {
                setShowEditModal(false);
                setEditingItem(null);
                setEditPhotoPreview(null);
                if (editPhotoRef.current) editPhotoRef.current.value = '';
            },
        });
    };

    const handleDelete = (user: UserItem) => {
        if (confirm(`Pindahkan data "${user.name}" ke Baru Dihapus?`)) {
            router.delete(route('dashboard.anggota.destroy', user.id));
        }
    };

    const handleRestore = (user: UserItem) => {
        if (confirm(`Pulihkan data "${user.name}" dari Baru Dihapus?`)) {
            router.post(route('dashboard.anggota.restore', user.id));
        }
    };

    const handleForceDelete = (user: UserItem) => {
        if (
            confirm(
                `PERINGATAN: Apakah Anda yakin ingin menghapus permanen "${user.name}"?\nAkun dan profil anggota akan dihapus secara permanen!`
            )
        ) {
            router.delete(route('dashboard.anggota.force-delete', user.id));
        }
    };

    const handleFilter = (newRole?: string, newDivisi?: string, newSort?: string) => {
        const r = newRole !== undefined ? newRole : roleFilter;
        const d = newDivisi !== undefined ? newDivisi : divisiFilter;
        const s = newSort !== undefined ? newSort : sortFilter;

        router.get(
            route('dashboard.anggota'),
            {
                role: r || undefined,
                divisi: d || undefined,
                search: search || undefined,
                sort: s || undefined,
                trash: showTrash ? 1 : undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
            }
        );
    };

    const handleSearchSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        handleFilter();
    };

    const users = anggotaList?.data || [];

    const getRoleBadge = (roleValue: string, jabatan?: string | null) => {
        const r = typeof roleValue === 'object' ? (roleValue as any)?.value : roleValue;
        if (r === 'admin') {
            return (
                <span className="px-2.5 py-1 rounded-full bg-red-50 text-red-700 text-xs font-semibold border border-red-200">
                    Administrator
                </span>
            );
        }
        if (r === 'pengurus') {
            return (
                <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#0054d6] text-xs font-semibold border border-blue-200">
                    Pengurus {jabatan ? `(${jabatan.toUpperCase()})` : ''}
                </span>
            );
        }
        if (r === 'mentor') {
            return (
                <span className="px-2.5 py-1 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold border border-purple-200">
                    Mentor
                </span>
            );
        }
        return (
            <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
                Anggota Aktif
            </span>
        );
    };

    return (
        <DashboardLayout title={isAuthorized ? 'Kelola Anggota' : 'Daftar Anggota'}>
            <Head title={`${isAuthorized ? 'Kelola Anggota' : 'Daftar Anggota'} ${showTrash ? '(Baru Dihapus) ' : ''}- Dashboard FKTP`} />

            <div className="flex flex-col gap-6">
                {/* Submenu Navigation: hanya tampil jika memiliki akses Kelola Jurusan */}
                {isAuthorized && (
                    <div className="flex flex-wrap items-center gap-2 border-b border-[var(--border)] pb-3">
                        <button
                            type="button"
                            onClick={() => setActiveSection('anggota')}
                            className={`px-4 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.08em] border transition-colors ${
                                activeSection === 'anggota'
                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]'
                            }`}
                        >
                            Daftar Anggota
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveSection('jurusan')}
                            className={`px-4 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.08em] border transition-colors ${
                                activeSection === 'jurusan'
                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]'
                            }`}
                        >
                            Kelola Jurusan ({jurusanOptions.length})
                        </button>
                    </div>
                )}

                {/* Bagian Kelola Jurusan (CRUD) */}
                {isAuthorized && activeSection === 'jurusan' && (
                    <div className="bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)] space-y-5">
                        <div className="pb-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                                <h2 className="font-serif text-2xl font-semibold text-[var(--text)]">
                                    Manajemen Jurusan SMKN 1 Cimahi
                                </h2>
                                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                    Kelola daftar kompetensi keahlian beserta lama studi (3 tahun atau 4 tahun) untuk perhitungan tahun kelulusan.
                                </p>
                            </div>
                            {editingJurusan && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEditingJurusan(null);
                                        jurusanForm.reset();
                                        jurusanForm.clearErrors();
                                    }}
                                    className="px-3 py-1.5 rounded-[4px] border border-[var(--border)] text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text)] self-start"
                                >
                                    Batal Edit
                                </button>
                            )}
                        </div>

                        {isAdmin && (
                            <form onSubmit={handleSubmitJurusan} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                                <div>
                                    <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1">
                                        Kode Jurusan *
                                    </label>
                                    <input
                                        type="text"
                                        value={jurusanForm.data.kode}
                                        onChange={(e) => jurusanForm.setData('kode', e.target.value.toUpperCase())}
                                        placeholder="Contoh: SIJA"
                                        required
                                        className="w-full px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                    />
                                    {jurusanForm.errors.kode && (
                                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">{jurusanForm.errors.kode}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1">
                                        Nama Jurusan *
                                    </label>
                                    <input
                                        type="text"
                                        value={jurusanForm.data.nama}
                                        onChange={(e) => jurusanForm.setData('nama', e.target.value)}
                                        placeholder="Sistem Informasi Jaringan..."
                                        required
                                        className="w-full px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                    />
                                    {jurusanForm.errors.nama && (
                                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">{jurusanForm.errors.nama}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1">
                                        Lama Studi *
                                    </label>
                                    <select
                                        value={jurusanForm.data.lama_studi}
                                        onChange={(e) => jurusanForm.setData('lama_studi', e.target.value)}
                                        required
                                        className="w-full px-3 py-2 rounded-[4px] border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--text)]"
                                    >
                                        <option value="3">3 Tahun</option>
                                        <option value="4">4 Tahun</option>
                                    </select>
                                    {jurusanForm.errors.lama_studi && (
                                        <p className="text-xs text-red-600 dark:text-red-400 mt-1">{jurusanForm.errors.lama_studi}</p>
                                    )}
                                </div>
                                <div className="flex items-end">
                                    <button
                                        type="submit"
                                        disabled={jurusanForm.processing}
                                        className="editorial-btn-primary w-full py-2.5 px-4 text-xs uppercase tracking-[0.08em] font-semibold disabled:opacity-50"
                                    >
                                        {jurusanForm.processing
                                            ? 'Menyimpan...'
                                            : editingJurusan
                                                ? 'Simpan Perubahan'
                                                : 'Tambah Jurusan'}
                                    </button>
                                </div>
                            </form>
                        )}

                        <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-[4px]">
                            {jurusanOptions.map((jur) => (
                                <div
                                    key={jur.id}
                                    className="px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[var(--bg)]"
                                >
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--btn-primary)]">
                                            {jur.kode}
                                        </span>
                                        <span className="font-semibold text-sm text-[var(--text)]">
                                            {jur.nama}
                                        </span>
                                        <span className="text-xs text-[var(--text-secondary)]">
                                            • Program {jur.lama_studi} Tahun
                                        </span>
                                    </div>
                                    {isAdmin && (
                                        <div className="flex items-center gap-2 shrink-0">
                                            <button
                                                type="button"
                                                onClick={() => startEditJurusan(jur)}
                                                className="px-3 py-1 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-xs font-semibold text-[var(--text)] hover:border-[var(--btn-primary)]"
                                            >
                                                Edit
                                            </button>
                                            <button
                                                type="button"
                                                disabled={deletingJurusanId === jur.id || jurusanOptions.length <= 1}
                                                onClick={() => handleDeleteJurusan(jur)}
                                                className="px-3 py-1 rounded-[4px] border border-red-600/40 bg-red-50 dark:bg-red-950/30 text-xs font-semibold text-red-700 dark:text-red-300 disabled:opacity-40"
                                            >
                                                Hapus
                                            </button>
                                        </div>
                                    )}
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                {activeSection === 'anggota' && (
                <>
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-[var(--surface)] rounded-[4px] p-6 border border-[var(--border)]">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] bg-[var(--surface-alt)] text-[var(--btn-primary)] text-xs font-semibold mb-2">
                            <span className="material-symbols-outlined text-[15px]">badge</span>
                            <span>Keanggotaan FKTP</span>
                        </div>
                        <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--text)] tracking-tight">
                            Direktori Anggota & Pengurus {showTrash && <span className="text-red-600">(Baru Dihapus)</span>}
                        </h1>
                        <p className="text-sm text-[var(--text-secondary)] mt-1">
                            {showTrash
                                ? 'Daftar anggota yang baru dihapus dan dapat dipulihkan.'
                                : 'Database terintegrasi profil anggota, angkatan, jurusan, dan pengurus divisi.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                        {/* Download / Export Buttons (Hanya Admin, Pengurus Inti, atau Mentor) */}
                        {canExport && (
                            <>
                                <a
                                    href={route('dashboard.anggota.export-excel', {
                                        role: roleFilter || undefined,
                                        divisi: divisiFilter || undefined,
                                        search: search || undefined,
                                    })}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition-all shadow-sm"
                                    title="Unduh data anggota dalam format Excel (.csv)"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                    <span>Ekspor Excel</span>
                                </a>

                                <a
                                    href={route('dashboard.anggota.export-pdf', {
                                        role: roleFilter || undefined,
                                        divisi: divisiFilter || undefined,
                                        search: search || undefined,
                                    })}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-200 hover:bg-rose-100 transition-all shadow-sm"
                                    title="Unduh dokumen direktori anggota dalam format PDF (.pdf)"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                                    </svg>
                                    <span>Unduh PDF</span>
                                </a>
                            </>
                        )}

                        {/* Toggle Trash Button (Hanya Admin & Pengurus Inti) */}
                        {isAuthorized && (
                            <Link
                                href={route('dashboard.anggota', showTrash ? {} : { trash: 1 })}
                                className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold border transition-all ${
                                    showTrash
                                        ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                <span className="material-symbols-outlined text-[18px]">
                                    {showTrash ? 'inventory_2' : 'delete'}
                                </span>
                                <span>{showTrash ? 'Kembali ke Anggota Aktif' : `Baru Dihapus (${trashCount})`}</span>
                            </Link>
                        )}

                        {isAuthorized && !showTrash && (
                            <>
                                <button
                                    type="button"
                                    onClick={() => setShowImportModal(true)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 transition-all"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                    </svg>
                                    <span>Impor Data</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(true)}
                                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0054d6] hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-blue-500/20 transition-all active:scale-95"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                    </svg>
                                    <span>Tambah Anggota</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Stats Row */}
                <div className={`grid grid-cols-1 sm:grid-cols-2 ${isAuthorized ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">groups</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Anggota Aktif</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.total_anggota} Siswa</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0054d6] flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">shield_person</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Pengurus</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.total_pengurus} Siswa</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">psychology</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Mentor & Pembina</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.total_mentor} Orang</div>
                        </div>
                    </div>

                    {isAuthorized && (
                        <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                            <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                                <span className="material-symbols-outlined text-2xl">delete_sweep</span>
                            </div>
                            <div>
                                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Baru Dihapus</div>
                                <div className="text-2xl font-black text-slate-800 mt-0.5">{trashCount} Anggota</div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Filter & Search Bar */}
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex flex-col md:flex-row items-center justify-between gap-4">
                    <form onSubmit={handleSearchSubmit} className="w-full md:w-80 relative">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari nama, username, kelas..."
                            className="w-full pl-10 pr-4 py-2 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                        <span className="material-symbols-outlined text-[18px] text-slate-400 absolute left-3.5 top-2.5">
                            search
                        </span>
                    </form>

                    <div className="flex items-center gap-2 overflow-x-auto w-full md:w-auto pb-1">
                        <button
                            type="button"
                            onClick={() => {
                                setRoleFilter('');
                                handleFilter('');
                            }}
                            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all shrink-0 ${
                                roleFilter === ''
                                    ? 'bg-[#0054d6] text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            Semua
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setRoleFilter('pengurus');
                                handleFilter('pengurus');
                            }}
                            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all shrink-0 ${
                                roleFilter === 'pengurus'
                                    ? 'bg-[#0054d6] text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            Pengurus
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setRoleFilter('mentor');
                                handleFilter('mentor');
                            }}
                            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all shrink-0 ${
                                roleFilter === 'mentor'
                                    ? 'bg-[#0054d6] text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            Mentor
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setRoleFilter('anggota');
                                handleFilter('anggota');
                            }}
                            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all shrink-0 ${
                                roleFilter === 'anggota'
                                    ? 'bg-[#0054d6] text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            Anggota
                        </button>

                        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-1.5 shrink-0 ml-auto">
                            <span className="material-symbols-outlined text-[18px] text-slate-400">sort</span>
                            <select
                                value={sortFilter}
                                onChange={(e) => {
                                    setSortFilter(e.target.value);
                                    handleFilter(undefined, undefined, e.target.value);
                                }}
                                className="bg-transparent text-xs font-semibold text-slate-700 focus:outline-none cursor-pointer"
                            >
                                <option value="latest">Terbaru</option>
                                <option value="oldest">Terlama</option>
                                <option value="name_asc">Nama (A - Z)</option>
                                <option value="name_desc">Nama (Z - A)</option>
                                <option value="kelas_asc">Kelas (A - Z)</option>
                                <option value="kelas_desc">Kelas (Z - A)</option>
                            </select>
                        </div>
                    </div>
                </div>

                {/* Table */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 text-xs font-bold text-slate-400 uppercase tracking-wider">
                                    <th className="pb-4 pl-3 w-12 text-center">No</th>
                                    <th
                                        className="pb-4 pl-2 cursor-pointer hover:text-slate-700 select-none"
                                        onClick={() => {
                                            const next = sortFilter === 'name_asc' ? 'name_desc' : 'name_asc';
                                            setSortFilter(next);
                                            handleFilter(undefined, undefined, next);
                                        }}
                                        title="Urutkan berdasarkan nama"
                                    >
                                        <div className="flex items-center gap-1">
                                            <span>Nama Lengkap</span>
                                            <span className="material-symbols-outlined text-[14px]">
                                                {sortFilter === 'name_asc' ? 'arrow_upward' : sortFilter === 'name_desc' ? 'arrow_downward' : 'unfold_more'}
                                            </span>
                                        </div>
                                    </th>
                                    <th
                                        className="pb-4 cursor-pointer hover:text-slate-700 select-none"
                                        onClick={() => {
                                            const next = sortFilter === 'kelas_asc' ? 'kelas_desc' : 'kelas_asc';
                                            setSortFilter(next);
                                            handleFilter(undefined, undefined, next);
                                        }}
                                        title="Urutkan berdasarkan kelas"
                                    >
                                        <div className="flex items-center gap-1">
                                            <span>Kelas & Jurusan</span>
                                            <span className="material-symbols-outlined text-[14px]">
                                                {sortFilter === 'kelas_asc' ? 'arrow_upward' : sortFilter === 'kelas_desc' ? 'arrow_downward' : 'unfold_more'}
                                            </span>
                                        </div>
                                    </th>
                                    <th className="pb-4">Status</th>
                                    <th className="pb-4 pr-2 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 text-sm">
                                {users.length === 0 ? (
                                    <tr>
                                        <td colSpan={5} className="py-12 text-center text-slate-400">
                                            <div className="w-12 h-12 mx-auto rounded-full bg-slate-100 flex items-center justify-center text-slate-400 mb-2">
                                                <span className="material-symbols-outlined text-2xl">person_off</span>
                                            </div>
                                            <p className="text-sm font-semibold text-slate-600">
                                                {showTrash ? 'Daftar Baru Dihapus kosong.' : 'Tidak ada data anggota ditemukan.'}
                                            </p>
                                        </td>
                                    </tr>
                                ) : (
                                    users.map((item, index) => {
                                        const profile = item.anggota_profile;
                                        const rowNumber = (anggotaList?.from || 1) + index;
                                        const kelasDanJurusan = profile?.kelas
                                            ? (profile.jurusan ? `${profile.kelas}, ${profile.jurusan}` : profile.kelas)
                                            : '-';
                                        return (
                                            <tr key={item.id} className="hover:bg-slate-50/70 transition-colors">
                                                <td className="py-4 pl-3 text-center text-slate-400 font-semibold text-xs">
                                                    {rowNumber}
                                                </td>
                                                <td className="py-4 pl-2">
                                                    <div className="flex items-center gap-3">
                                                        {item.avatar_url ? (
                                                            <img
                                                                src={item.avatar_url}
                                                                alt={item.name}
                                                                className="w-10 h-10 rounded-full object-cover object-top border border-[var(--border)] shrink-0"
                                                            />
                                                        ) : (
                                                            <div className="w-10 h-10 rounded-full bg-blue-100 text-[#0054d6] font-bold flex items-center justify-center text-sm shrink-0">
                                                                {item.name.charAt(0).toUpperCase()}
                                                            </div>
                                                        )}
                                                        <div className="font-bold text-slate-800 text-sm">{item.name}</div>
                                                    </div>
                                                </td>
                                                <td className="py-4 font-medium text-slate-700">
                                                    {kelasDanJurusan}
                                                </td>
                                                <td className="py-4">
                                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                                        Anggota aktif
                                                    </span>
                                                </td>
                                                <td className="py-4 pr-2 text-right whitespace-nowrap">
                                                    {showTrash ? (
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRestore(item)}
                                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors"
                                                            >
                                                                <span className="material-symbols-outlined text-[16px]">restore_from_trash</span>
                                                                <span>Pulihkan</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleForceDelete(item)}
                                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors"
                                                            >
                                                                <span className="material-symbols-outlined text-[16px]">delete_forever</span>
                                                                <span>Permanen</span>
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <div className="inline-flex items-center gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    alert(
                                                                        `Data Anggota:\nNo: ${rowNumber}\nNama: ${item.name}\nKelas: ${
                                                                            profile?.kelas || '-'
                                                                        }\nJurusan: ${profile?.jurusan || '-'}\nStatus: Anggota Aktif`
                                                                    )
                                                                }
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                                                            >
                                                                <span className="material-symbols-outlined text-[16px]">info</span>
                                                                <span>Detail</span>
                                                            </button>
                                                            {isAuthorized && (
                                                                <>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleOpenEdit(item)}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0054d6] text-xs font-semibold transition-colors"
                                                                    >
                                                                        <span className="material-symbols-outlined text-[16px]">edit</span>
                                                                        <span>Edit</span>
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDelete(item)}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors"
                                                                    >
                                                                        <span className="material-symbols-outlined text-[16px]">delete</span>
                                                                        <span>Hapus</span>
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pagination */}
                {anggotaList?.links && anggotaList.links.length > 3 && (
                    <div className="flex items-center justify-center gap-2 mt-2">
                        {anggotaList.links.map((link, idx) => (
                            <Link
                                key={idx}
                                href={link.url || '#'}
                                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                                    link.active
                                        ? 'bg-[#0054d6] text-white shadow-md'
                                        : link.url
                                        ? 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
                                        : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                }`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
                </>
                )}
            </div>

            {/* Modal Tambah Anggota */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Tambah Anggota Baru</h3>
                                <p className="text-xs text-slate-400">Username dan password akan dibuat otomatis jika dikosongkan</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowCreateModal(false)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
                            >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="mt-5 flex flex-col gap-4">
                            {/* Foto Profil Anggota */}
                            <div className="p-3.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border)]">
                                <label className="block text-xs font-bold uppercase mb-2 text-[var(--text)]">
                                    Foto Profil Anggota (Opsional)
                                </label>
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-20 rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden flex items-center justify-center shrink-0">
                                        {createPhotoPreview ? (
                                            <img src={createPhotoPreview} alt="Preview Foto" className="w-full h-full object-cover object-top" />
                                        ) : (
                                            <span className="text-[10px] text-[var(--text-secondary)] text-center px-1">Belum ada foto</span>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0 space-y-1.5">
                                        <input
                                            ref={createPhotoRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0] || null;
                                                createForm.setData('foto', f);
                                                setCreatePhotoPreview(f ? URL.createObjectURL(f) : null);
                                            }}
                                            className="w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[var(--border)] file:text-xs file:font-semibold file:bg-[var(--bg)] file:text-[var(--text)] cursor-pointer"
                                        />
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-[11px] text-[var(--text-secondary)]">JPG, PNG, WEBP. Maks 5 MB.</p>
                                            {createPhotoPreview && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        createForm.setData('foto', null);
                                                        setCreatePhotoPreview(null);
                                                        if (createPhotoRef.current) createPhotoRef.current.value = '';
                                                    }}
                                                    className="text-[11px] font-semibold text-red-500 hover:underline shrink-0"
                                                >
                                                    Hapus Foto
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                {createForm.errors.foto && (
                                    <p className="text-xs text-red-500 mt-1">{createForm.errors.foto}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Nama Lengkap <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.name}
                                    onChange={(e) => createForm.setData('name', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Contoh: Muhammad Farhan"
                                    required
                                />
                                {createForm.errors.name && (
                                    <p className="text-xs text-red-500 mt-1">{createForm.errors.name}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Email (Opsional)
                                    </label>
                                    <input
                                        type="email"
                                        value={createForm.data.email}
                                        onChange={(e) => createForm.setData('email', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        placeholder="farhan@gmail.com (opsional)"
                                    />
                                    {createForm.errors.email && (
                                        <p className="text-xs text-red-500 mt-1">{createForm.errors.email}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        No. WhatsApp / HP (Opsional)
                                    </label>
                                    <input
                                        type="text"
                                        value={createForm.data.no_hp}
                                        onChange={(e) => createForm.setData('no_hp', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        placeholder="08123456789"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Angkatan FKTP (Opsional)
                                    </label>
                                    <select
                                        value={createForm.data.angkatan_fktp}
                                        onChange={(e) => createForm.setData('angkatan_fktp', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white text-slate-800"
                                    >
                                        <option value="">-- Opsional (Tanpa Angkatan FKTP) --</option>
                                        {ANGKATAN_FKTP_CHOICES.map((num) => (
                                            <option key={num} value={String(num)}>
                                                Angkatan {num}
                                            </option>
                                        ))}
                                    </select>
                                    {createForm.errors.angkatan_fktp && (
                                        <p className="text-xs text-red-500 mt-1">{createForm.errors.angkatan_fktp}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Angkatan Sekolah (@51+) <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={createForm.data.angkatan_sekolah}
                                        onChange={(e) => createForm.setData('angkatan_sekolah', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white text-slate-800"
                                        required
                                    >
                                        {ANGKATAN_SEKOLAH_CHOICES.map((num) => (
                                            <option key={num} value={String(num)}>
                                                @{num}
                                            </option>
                                        ))}
                                    </select>
                                    {createForm.errors.angkatan_sekolah && (
                                        <p className="text-xs text-red-500 mt-1">{createForm.errors.angkatan_sekolah}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Jurusan <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={createForm.data.jurusan}
                                        onChange={(e) => {
                                            const jurVal = e.target.value;
                                            createForm.setData((prev) => ({
                                                ...prev,
                                                jurusan: jurVal,
                                                tahun_kelulusan: computeKelulusanByJurusan(jurVal),
                                            }));
                                        }}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white text-slate-800"
                                        required
                                    >
                                        {jurusanOptions.map((j) => (
                                            <option key={j.id} value={j.label}>
                                                {j.label} — {j.lama_studi} Thn
                                            </option>
                                        ))}
                                    </select>
                                    {createForm.errors.jurusan && (
                                        <p className="text-xs text-red-500 mt-1">{createForm.errors.jurusan}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Kelas <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={createForm.data.kelas}
                                        onChange={(e) => createForm.setData('kelas', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white text-slate-800"
                                        required
                                    >
                                        {KELAS_OPTIONS.map((k) => {
                                            const kode = getJurusanKode(createForm.data.jurusan);
                                            return (
                                                <option key={k} value={k}>
                                                    {kode ? `${kode} ${k}` : `Kelas ${k}`}
                                                </option>
                                            );
                                        })}
                                    </select>
                                    {createForm.errors.kelas && (
                                        <p className="text-xs text-red-500 mt-1">{createForm.errors.kelas}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Tahun Kelulusan <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min={2026}
                                        max={2110}
                                        required
                                        value={createForm.data.tahun_kelulusan}
                                        onChange={(e) => createForm.setData('tahun_kelulusan', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        placeholder="2029 / 2030"
                                    />
                                    {createForm.errors.tahun_kelulusan && (
                                        <p className="text-xs text-red-500 mt-1">{createForm.errors.tahun_kelulusan}</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Password (Opsional)
                                </label>
                                <PasswordInput
                                    value={createForm.data.password}
                                    onChange={(e) => createForm.setData('password', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Dibuat acak otomatis jika dikosongkan"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 mt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-sm font-semibold transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={createForm.processing}
                                    className="px-6 py-2.5 rounded-xl bg-[#0054d6] hover:bg-blue-700 text-white text-sm font-semibold shadow-md transition-all disabled:opacity-50"
                                >
                                    {createForm.processing ? 'Menyimpan...' : 'Simpan Anggota'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Edit Anggota */}
            {showEditModal && editingItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Edit Data Anggota</h3>
                                <p className="text-xs text-slate-400">Perbarui profil atau reset password</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowEditModal(false);
                                    setEditingItem(null);
                                }}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
                            >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleEditSubmit} className="mt-5 flex flex-col gap-4">
                            {/* Foto Profil Anggota */}
                            <div className="p-3.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border)]">
                                <label className="block text-xs font-bold uppercase mb-2 text-[var(--text)]">
                                    Foto Profil Anggota
                                </label>
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-20 rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden flex items-center justify-center shrink-0">
                                        {editPhotoPreview ? (
                                            <img src={editPhotoPreview} alt="Preview Foto" className="w-full h-full object-cover object-top" />
                                        ) : (
                                            <span className="text-[10px] text-[var(--text-secondary)] text-center px-1">Belum ada foto</span>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0 space-y-1.5">
                                        <input
                                            ref={editPhotoRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={(e) => {
                                                const f = e.target.files?.[0] || null;
                                                editForm.setData((prev) => ({ ...prev, foto: f, hapus_foto: false }));
                                                setEditPhotoPreview(f ? URL.createObjectURL(f) : editingItem?.avatar_url || null);
                                            }}
                                            className="w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[var(--border)] file:text-xs file:font-semibold file:bg-[var(--bg)] file:text-[var(--text)] cursor-pointer"
                                        />
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-[11px] text-[var(--text-secondary)]">Unggah gambar baru untuk mengganti foto (maks 5 MB).</p>
                                            {editPhotoPreview && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        editForm.setData((prev) => ({ ...prev, foto: null, hapus_foto: true }));
                                                        setEditPhotoPreview(null);
                                                        if (editPhotoRef.current) editPhotoRef.current.value = '';
                                                    }}
                                                    className="text-[11px] font-semibold text-red-500 hover:underline shrink-0"
                                                >
                                                    Hapus Foto
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                                {editForm.errors.foto && (
                                    <p className="text-xs text-red-500 mt-1">{editForm.errors.foto}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Nama Lengkap <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.name}
                                    onChange={(e) => editForm.setData('name', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                                {editForm.errors.name && (
                                    <p className="text-xs text-red-500 mt-1">{editForm.errors.name}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Email (Opsional)
                                    </label>
                                    <input
                                        type="email"
                                        value={editForm.data.email}
                                        onChange={(e) => editForm.setData('email', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        placeholder="Kosongkan jika tidak ada"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        No. WhatsApp / HP (Opsional)
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.data.no_hp}
                                        onChange={(e) => editForm.setData('no_hp', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        placeholder="Kosongkan jika tidak ada"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Angkatan FKTP (Opsional)
                                    </label>
                                    <select
                                        value={editForm.data.angkatan_fktp}
                                        onChange={(e) => editForm.setData('angkatan_fktp', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white text-slate-800"
                                    >
                                        <option value="">-- Opsional (Tanpa Angkatan FKTP) --</option>
                                        {ANGKATAN_FKTP_CHOICES.map((num) => (
                                            <option key={num} value={String(num)}>
                                                Angkatan {num}
                                            </option>
                                        ))}
                                    </select>
                                    {editForm.errors.angkatan_fktp && (
                                        <p className="text-xs text-red-500 mt-1">{editForm.errors.angkatan_fktp}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Angkatan Sekolah (@51+) <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={editForm.data.angkatan_sekolah}
                                        onChange={(e) => editForm.setData('angkatan_sekolah', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white text-slate-800"
                                        required
                                    >
                                        {ANGKATAN_SEKOLAH_CHOICES.map((num) => (
                                            <option key={num} value={String(num)}>
                                                @{num}
                                            </option>
                                        ))}
                                    </select>
                                    {editForm.errors.angkatan_sekolah && (
                                        <p className="text-xs text-red-500 mt-1">{editForm.errors.angkatan_sekolah}</p>
                                    )}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Jurusan <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={editForm.data.jurusan}
                                        onChange={(e) => {
                                            const jurVal = e.target.value;
                                            editForm.setData((prev) => ({
                                                ...prev,
                                                jurusan: jurVal,
                                                tahun_kelulusan: computeKelulusanByJurusan(jurVal),
                                            }));
                                        }}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white text-slate-800"
                                        required
                                    >
                                        {!jurusanOptions.some((j) => j.label === editForm.data.jurusan) && editForm.data.jurusan && (
                                            <option value={editForm.data.jurusan}>{editForm.data.jurusan}</option>
                                        )}
                                        {jurusanOptions.map((j) => (
                                            <option key={j.id} value={j.label}>
                                                {j.label} — {j.lama_studi} Thn
                                            </option>
                                        ))}
                                    </select>
                                    {editForm.errors.jurusan && (
                                        <p className="text-xs text-red-500 mt-1">{editForm.errors.jurusan}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Kelas <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={editForm.data.kelas}
                                        onChange={(e) => editForm.setData('kelas', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white text-slate-800"
                                        required
                                    >
                                        {editForm.data.kelas && !KELAS_OPTIONS.includes(editForm.data.kelas as (typeof KELAS_OPTIONS)[number]) && (
                                            <option value={editForm.data.kelas}>{editForm.data.kelas}</option>
                                        )}
                                        {KELAS_OPTIONS.map((k) => {
                                            const kode = getJurusanKode(editForm.data.jurusan);
                                            return (
                                                <option key={k} value={k}>
                                                    {kode ? `${kode} ${k}` : `Kelas ${k}`}
                                                </option>
                                            );
                                        })}
                                    </select>
                                    {editForm.errors.kelas && (
                                        <p className="text-xs text-red-500 mt-1">{editForm.errors.kelas}</p>
                                    )}
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Tahun Kelulusan <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="number"
                                        min={2026}
                                        max={2110}
                                        required
                                        value={editForm.data.tahun_kelulusan}
                                        onChange={(e) => editForm.setData('tahun_kelulusan', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                    {editForm.errors.tahun_kelulusan && (
                                        <p className="text-xs text-red-500 mt-1">{editForm.errors.tahun_kelulusan}</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Password Baru (Opsional)
                                </label>
                                <PasswordInput
                                    value={editForm.data.password}
                                    onChange={(e) => editForm.setData('password', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Kosongkan jika tidak ingin mengubah password"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 mt-3">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowEditModal(false);
                                        setEditingItem(null);
                                    }}
                                    className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-sm font-semibold transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editForm.processing}
                                    className="px-6 py-2.5 rounded-xl bg-[#0054d6] hover:bg-blue-700 text-white text-sm font-semibold shadow-md transition-all disabled:opacity-50"
                                >
                                    {editForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Impor Data Anggota */}
            {showImportModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl border border-slate-100">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Impor Data Anggota</h3>
                                <p className="text-xs text-slate-400">Unggah berkas Excel (.xlsx, .csv) atau Word (.docx)</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowImportModal(false)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
                            >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleImportSubmit} className="mt-5 flex flex-col gap-4">
                            {/* Download Templates Banner */}
                            <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-2xl space-y-2">
                                <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                                    <span className="material-symbols-outlined text-[18px] text-blue-700">download</span>
                                    <span>Unduh Template Format Standar:</span>
                                </div>
                                <p className="text-[11px] text-blue-800/80 leading-relaxed">
                                    Gunakan template agar sistem mengenali kolom Nama Lengkap, Email, No HP, Angkatan FKTP (1,2,3...), Angkatan Sekolah (51,52...), Jurusan, Tahun Kelulusan, dan Password secara otomatis.
                                </p>
                                <div className="flex gap-2 pt-1">
                                    <a
                                        href={route('dashboard.anggota.template', { format: 'csv' })}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 transition"
                                    >
                                        <span>Template Excel (.csv)</span>
                                    </a>
                                    <a
                                        href={route('dashboard.anggota.template', { format: 'docx' })}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold text-blue-800 bg-blue-100 hover:bg-blue-200 transition"
                                    >
                                        <span>Template Docs (.docx)</span>
                                    </a>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Pilih Berkas *
                                </label>
                                <input
                                    type="file"
                                    required
                                    accept=".xlsx,.csv,.docx,.doc,.txt"
                                    onChange={(e) => importForm.setData('file', e.target.files ? e.target.files[0] : null)}
                                    className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-[#0054d6] hover:file:bg-blue-100 cursor-pointer border border-slate-200 rounded-xl p-2 bg-slate-50"
                                />
                                {importForm.errors.file && (
                                    <p className="text-xs text-red-500 mt-1">{importForm.errors.file}</p>
                                )}
                            </div>

                            <p className="text-[11px] text-amber-800 bg-amber-50 p-3 rounded-xl border border-amber-200 leading-relaxed">
                                ℹ Anggota yang diimpor akan otomatis dibuatkan akun pengguna (username & password) dan langsung tersimpan di sistem serta dapat diekspor di menu Akun Anggota.
                            </p>

                            <p className="text-[11px] text-blue-900 bg-blue-50/80 p-3 rounded-xl border border-blue-200 leading-relaxed">
                                💡 <strong>Tips:</strong> Kolom <strong>Email</strong> dan <strong>No. WhatsApp</strong> bersifat opsional. Jika siswa belum memiliki data tersebut, isi dengan tanda minus (<strong>-</strong>) atau kosongkan pada berkas impor.
                            </p>

                            <div className="flex items-center justify-end gap-3 mt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowImportModal(false)}
                                    className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-sm font-semibold transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={importForm.processing || !importForm.data.file}
                                    className="px-6 py-2.5 rounded-xl bg-[#0054d6] hover:bg-blue-700 text-white text-sm font-semibold shadow-md transition-all disabled:opacity-50"
                                >
                                    {importForm.processing ? 'Memproses Impor...' : 'Mulai Impor Data'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
