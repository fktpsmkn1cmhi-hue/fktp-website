import { useRef, useState } from 'react';
import { Head, Link, router, usePage, useForm } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import PasswordInput from '@/Components/PasswordInput';
import { PageProps } from '@/types';

interface AnggotaProfile {
    id: number;
    kelas: string | null;
    jurusan: string | null;
    angkatan: string | null;
    angkatan_fktp?: number | null;
    angkatan_sekolah?: number | null;
    tahun_kelulusan?: number | null;
    tanggal_lahir?: string | null;
    keahlian?: string | null;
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
}

interface AnggotaOption {
    id: number;
    name: string;
    email: string;
    no_hp: string;
    avatar_url?: string | null;
    kelas: string;
    jurusan: string;
    angkatan?: string;
    angkatan_fktp?: string;
    tahun_kelulusan?: string;
    tanggal_lahir?: string;
    keahlian?: string;
}

interface JurusanOption {
    id: number;
    kode: string;
    nama: string;
    lama_studi: number;
    label: string;
}

interface Props {
    pengurusList: PaginatedData<UserItem>;
    stats: {
        total_pengurus: number;
        total_aktif?: number;
        total_pasif?: number;
        total_lengser?: number;
        divisi_inti: number;
        divisi_media: number;
        divisi_acara: number;
        divisi_pendidikan: number;
        divisi_humas: number;
    };
    filters: {
        divisi?: string;
        angkatan?: string;
        jurusan?: string;
        status?: string;
        search?: string;
        sort?: string;
    };
    angkatanOptions?: string[];
    jurusanOptions?: JurusanOption[];
    canManage?: boolean;
    showTrash?: boolean;
    trashCount?: number;
    anggotaOptions?: AnggotaOption[];
}

const DIVISI_OPTIONS = ['Media', 'Acara', 'Pendidikan', 'Humas', 'Inti'] as const;
const KELAS_OPTIONS = ['A', 'B', 'C'] as const;
const ANGKATAN_SEKOLAH_LIST = Array.from({ length: 15 }, (_, i) => String(51 + i));
const ANGKATAN_FKTP_LIST = Array.from({ length: 15 }, (_, i) => String(1 + i));
const STATUS_OPTIONS = [
    { value: 'aktif', label: 'Aktif', desc: 'Akun aktif & memiliki hak akses' },
    { value: 'pasif', label: 'Pasif (Nonaktif)', desc: 'Akun dinonaktifkan, butuh persetujuan Admin/Inti/Ketua' },
    { value: 'lengser', label: 'Lengser', desc: 'Masa bakti telah selesai' },
] as const;

const JABATAN_INTI = ['Ketua', 'Wakil Ketua', 'Sekretaris', 'Bendahara', 'OSIS'] as const;
const JABATAN_NON_INTI = ['Koordinator Divisi', 'Anggota Divisi'] as const;

export default function PengurusIndex({
    pengurusList,
    stats,
    filters = {},
    angkatanOptions = ['51', '52'],
    jurusanOptions = [],
    canManage = false,
    showTrash = false,
    trashCount = 0,
    anggotaOptions = [],
}: Props) {
    const { props: pageProps } = usePage<PageProps>();
    const isAdmin = pageProps.auth?.user?.role === 'admin';
    const [search, setSearch] = useState(filters.search || '');
    const [divisiFilter, setDivisiFilter] = useState(filters.divisi || '');
    const [angkatanFilter, setAngkatanFilter] = useState(filters.angkatan || '');
    const [jurusanFilter, setJurusanFilter] = useState(filters.jurusan || '');
    const [statusFilter, setStatusFilter] = useState(filters.status || '');
    const [sortFilter, setSortFilter] = useState(filters.sort || 'latest');

    const normalizeJurusanValue = (raw?: string | null): string => {
        if (!raw) return '';
        const found = jurusanOptions.find(
            (j) => j.label === raw || j.nama === raw || j.kode === raw
        );
        return found ? found.label : raw;
    };

    const getJurusanKode = (jurLabel?: string | null): string => {
        if (!jurLabel) return '';
        const found = jurusanOptions.find((j) => j.label === jurLabel || j.nama === jurLabel || j.kode === jurLabel);
        if (found?.kode) return found.kode;
        const match = jurLabel.match(/\(([^)]+)\)\s*$/);
        return match ? match[1].trim() : '';
    };

    const formatKelasWithJurusan = (kelas?: string | null, jurusan?: string | null): string => {
        const k = (kelas || '').trim();
        if (!k || k === '-') return '';
        const kode = getJurusanKode(jurusan);
        if (/^[A-Za-z0-9]{1,2}$/.test(k) && kode) {
            return `${kode} ${k.toUpperCase()}`;
        }
        return k;
    };

    const computeKelulusan = (jurLabel: string, angSekolah = '51'): string => {
        const jur = jurusanOptions.find((j) => j.label === jurLabel || j.nama === jurLabel || j.kode === jurLabel);
        const duration = jur?.lama_studi ?? 3;
        const baseYear = 2026 + Math.max(0, Number(angSekolah || 51) - 51);
        return String(baseYear + duration);
    };

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [showStatusModal, setShowStatusModal] = useState<UserItem | null>(null);
    const [editingItem, setEditingItem] = useState<UserItem | null>(null);

    const [deleteModal, setDeleteModal] = useState<{ item: UserItem; isPermanent?: boolean } | null>(null);

    const [createPhotoPreview, setCreatePhotoPreview] = useState<string | null>(null);
    const [editPhotoPreview, setEditPhotoPreview] = useState<string | null>(null);
    const createPhotoRef = useRef<HTMLInputElement>(null);
    const editPhotoRef = useRef<HTMLInputElement>(null);

    const createForm = useForm<{
        name: string;
        email: string;
        username: string;
        no_hp: string;
        divisi: string;
        jabatan: string;
        kelas: string;
        jurusan: string;
        angkatan_sekolah: string;
        angkatan_fktp: string;
        tahun_kelulusan: string;
        tanggal_lahir: string;
        keahlian: string;
        status: string;
        password: string;
        foto: File | null;
    }>({
        name: '',
        email: '',
        username: '',
        no_hp: '',
        divisi: 'Media',
        jabatan: 'Koordinator Divisi',
        kelas: 'A',
        jurusan: '',
        angkatan_sekolah: '51',
        angkatan_fktp: '',
        tahun_kelulusan: '2029',
        tanggal_lahir: '',
        keahlian: '',
        status: 'aktif',
        password: '',
        foto: null,
    });

    const editForm = useForm<{
        name: string;
        email: string;
        no_hp: string;
        divisi: string;
        jabatan: string;
        kelas: string;
        jurusan: string;
        angkatan_sekolah: string;
        angkatan_fktp: string;
        tahun_kelulusan: string;
        tanggal_lahir: string;
        keahlian: string;
        status: string;
        password: string;
        foto: File | null;
        hapus_foto: boolean;
    }>({
        name: '',
        email: '',
        no_hp: '',
        divisi: 'Media',
        jabatan: 'Koordinator Divisi',
        kelas: 'A',
        jurusan: '',
        angkatan_sekolah: '51',
        angkatan_fktp: '',
        tahun_kelulusan: '2029',
        tanggal_lahir: '',
        keahlian: '',
        status: 'aktif',
        password: '',
        foto: null,
        hapus_foto: false,
    });

    const statusForm = useForm({
        status: 'aktif',
    });

    const importForm = useForm<{ file: File | null }>({
        file: null,
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            route('dashboard.pengurus'),
            {
                search: search || undefined,
                divisi: divisiFilter || undefined,
                angkatan: angkatanFilter || undefined,
                status: statusFilter || undefined,
                sort: sortFilter || undefined,
                trash: showTrash ? 1 : undefined,
            },
            { preserveState: true }
        );
    };

    const handleFilterDivisi = (divisi: string) => {
        setDivisiFilter(divisi);
        router.get(
            route('dashboard.pengurus'),
            {
                search: search || undefined,
                divisi: divisi || undefined,
                angkatan: angkatanFilter || undefined,
                status: statusFilter || undefined,
                sort: sortFilter || undefined,
                trash: showTrash ? 1 : undefined,
            },
            { preserveState: true }
        );
    };

    const handleFilterStatus = (st: string) => {
        setStatusFilter(st);
        router.get(
            route('dashboard.pengurus'),
            {
                search: search || undefined,
                divisi: divisiFilter || undefined,
                angkatan: angkatanFilter || undefined,
                status: st || undefined,
                sort: sortFilter || undefined,
                trash: showTrash ? 1 : undefined,
            },
            { preserveState: true }
        );
    };

    const handleFilterAngkatan = (angkatan: string) => {
        setAngkatanFilter(angkatan);
        router.get(
            route('dashboard.pengurus'),
            {
                search: search || undefined,
                divisi: divisiFilter || undefined,
                angkatan: angkatan || undefined,
                status: statusFilter || undefined,
                sort: sortFilter || undefined,
                trash: showTrash ? 1 : undefined,
            },
            { preserveState: true }
        );
    };

    const handleFilterJurusan = (jur: string) => {
        setJurusanFilter(jur);
        router.get(
            route('dashboard.pengurus'),
            {
                search: search || undefined,
                divisi: divisiFilter || undefined,
                angkatan: angkatanFilter || undefined,
                jurusan: jur || undefined,
                status: statusFilter || undefined,
                sort: sortFilter || undefined,
                trash: showTrash ? 1 : undefined,
            },
            { preserveState: true }
        );
    };

    const handleFilterSort = (sortVal: string) => {
        setSortFilter(sortVal);
        router.get(
            route('dashboard.pengurus'),
            {
                search: search || undefined,
                divisi: divisiFilter || undefined,
                angkatan: angkatanFilter || undefined,
                status: statusFilter || undefined,
                sort: sortVal || undefined,
                trash: showTrash ? 1 : undefined,
            },
            { preserveState: true }
        );
    };

    const openEdit = (item: UserItem) => {
        setEditingItem(item);
        const curDivisi = item.anggota_profile?.divisi || 'Media';
        const rawTgl = item.anggota_profile?.tanggal_lahir ? String(item.anggota_profile.tanggal_lahir).slice(0, 10) : '';
        const angSekolah = item.anggota_profile?.angkatan_sekolah
            ? String(item.anggota_profile.angkatan_sekolah)
            : (item.anggota_profile?.angkatan && /^\d+$/.test(item.anggota_profile.angkatan) ? item.anggota_profile.angkatan : '51');

        const curJurusan = normalizeJurusanValue(item.anggota_profile?.jurusan);
        editForm.setData({
            name: item.name,
            email: item.email,
            no_hp: item.no_hp || '',
            divisi: curDivisi,
            jabatan: item.anggota_profile?.jabatan || (curDivisi === 'Inti' ? 'Ketua' : 'Anggota Divisi'),
            kelas: item.anggota_profile?.kelas && item.anggota_profile.kelas !== '-' ? item.anggota_profile.kelas : 'A',
            jurusan: curJurusan,
            angkatan_sekolah: angSekolah,
            angkatan_fktp: item.anggota_profile?.angkatan_fktp ? String(item.anggota_profile.angkatan_fktp) : '',
            tahun_kelulusan: item.anggota_profile?.tahun_kelulusan
                ? String(item.anggota_profile.tahun_kelulusan)
                : computeKelulusan(curJurusan, angSekolah),
            tanggal_lahir: rawTgl,
            keahlian: item.anggota_profile?.keahlian || '',
            status: item.anggota_profile?.status || 'aktif',
            password: '',
            foto: null,
            hapus_foto: false,
        });
        setEditPhotoPreview(item.avatar_url || null);
        if (editPhotoRef.current) editPhotoRef.current.value = '';
        setShowEditModal(true);
    };

    const openStatusChange = (item: UserItem) => {
        setShowStatusModal(item);
        statusForm.setData('status', item.anggota_profile?.status || 'aktif');
    };

    const handleStatusSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!showStatusModal) return;
        statusForm.post(route('dashboard.pengurus.status', showStatusModal.id), {
            onSuccess: () => {
                setShowStatusModal(null);
            },
        });
    };

    const handleCreatePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        createForm.setData('foto', file);
        setCreatePhotoPreview(file ? URL.createObjectURL(file) : null);
    };

    const handleEditPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        editForm.setData((prev) => ({ ...prev, foto: file, hapus_foto: false }));
        if (file) {
            setEditPhotoPreview(URL.createObjectURL(file));
        } else {
            setEditPhotoPreview(editingItem?.avatar_url || null);
        }
    };

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post(route('dashboard.pengurus.store'), {
            forceFormData: true,
            onSuccess: () => {
                setShowCreateModal(false);
                createForm.reset();
                setCreatePhotoPreview(null);
                if (createPhotoRef.current) createPhotoRef.current.value = '';
            },
        });
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem) return;
        editForm.post(route('dashboard.pengurus.update', editingItem.id), {
            forceFormData: true,
            onSuccess: () => {
                setShowEditModal(false);
                setEditingItem(null);
                editForm.reset();
                setEditPhotoPreview(null);
                if (editPhotoRef.current) editPhotoRef.current.value = '';
            },
        });
    };

    const handleImportSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        importForm.post(route('dashboard.pengurus.import'), {
            forceFormData: true,
            onSuccess: () => {
                setShowImportModal(false);
                importForm.reset();
            },
        });
    };

    const confirmDelete = (item: UserItem, isPermanent = false) => {
        setDeleteModal({ item, isPermanent });
    };

    const handleDelete = () => {
        if (!deleteModal) return;
        const { item, isPermanent } = deleteModal;

        if (isPermanent) {
            router.delete(route('dashboard.pengurus.force-delete', item.id), {
                onSuccess: () => setDeleteModal(null),
            });
        } else {
            router.delete(route('dashboard.pengurus.destroy', item.id), {
                onSuccess: () => setDeleteModal(null),
            });
        }
    };

    const handleRestore = (id: number) => {
        router.post(route('dashboard.pengurus.restore', id));
    };

    const getStatusBadge = (status?: string | null) => {
        switch (status) {
            case 'pasif':
                return {
                    label: 'Pasif (Nonaktif)',
                    color: 'bg-amber-100 text-amber-800 border-amber-300',
                    dot: 'bg-amber-500',
                };
            case 'lengser':
                return {
                    label: 'Lengser',
                    color: 'bg-gray-100 text-gray-700 border-gray-300',
                    dot: 'bg-gray-400',
                };
            case 'aktif':
            default:
                return {
                    label: 'Aktif',
                    color: 'bg-emerald-100 text-emerald-800 border-emerald-300',
                    dot: 'bg-emerald-500',
                };
        }
    };

    const getDivisiBadgeColor = (divisi?: string | null) => {
        switch (divisi) {
            case 'Inti':
                return 'bg-amber-100 text-amber-800 border-amber-300';
            case 'Media':
                return 'bg-indigo-100 text-indigo-800 border-indigo-300';
            case 'Acara':
                return 'bg-emerald-100 text-emerald-800 border-emerald-300';
            case 'Pendidikan':
                return 'bg-sky-100 text-sky-800 border-sky-300';
            case 'Humas':
                return 'bg-rose-100 text-rose-800 border-rose-300';
            default:
                return 'bg-gray-100 text-gray-800 border-gray-300';
        }
    };

    return (
        <DashboardLayout>
            <Head title="Kelola Pengurus Organisasi" />

            <div className="space-y-6">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-2 border-b border-[var(--border)]">
                    <div>
                        <div className="flex items-center gap-3">
                            <h1 className="font-serif text-2xl md:text-3xl font-bold text-[var(--text)]">
                                {showTrash ? 'Baru Dihapus: Pengurus' : 'Kelola Pengurus Organisasi'}
                            </h1>
                            {showTrash && (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-red-100 text-red-800 border border-red-200">
                                    Mode Terhapus
                                </span>
                            )}
                        </div>
                        <p className="font-sans text-sm text-[var(--text-secondary)] mt-1">
                            {showTrash
                                ? 'Daftar pengurus yang dinonaktifkan sementara. Data dapat dipulihkan atau dihapus permanen.'
                                : 'Struktur pengurus FKTP: Media, Acara, Pendidikan, Humas, dan Inti (Ketua, Wakil, Sekretaris, Bendahara, OSIS).'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                        {/* Download / Export Excel (Available for Admin, Inti, and Mentor) */}
                        <a
                            href={route('dashboard.pengurus.export-excel', { divisi: divisiFilter || undefined })}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-emerald-700 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 transition shadow-sm"
                            title="Unduh data pengurus dalam format Excel (.csv)"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span>Ekspor Excel</span>
                        </a>

                        {/* Download / Export PDF (Available for Admin, Inti, and Mentor) */}
                        <a
                            href={route('dashboard.pengurus.export-pdf', { divisi: divisiFilter || undefined })}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-rose-700 bg-rose-50 border border-rose-300 hover:bg-rose-100 transition shadow-sm"
                            title="Unduh rekap struktur pengurus dalam format PDF (.pdf)"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                            <span>Unduh PDF</span>
                        </a>

                        {/* Import & Create Buttons (Only for Admin and Inti) */}
                        {canManage && !showTrash && (
                            <>
                                <button
                                    onClick={() => setShowImportModal(true)}
                                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold text-blue-700 bg-blue-50 border border-blue-300 hover:bg-blue-100 transition shadow-sm"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
                                    </svg>
                                    <span>Impor Data</span>
                                </button>

                                <button
                                    onClick={() => setShowCreateModal(true)}
                                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold text-[var(--btn-primary-text)] bg-[var(--btn-primary)] hover:bg-[var(--btn-primary)]/90 transition shadow-sm"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                                    </svg>
                                    <span>Tambah Pengurus</span>
                                </button>
                            </>
                        )}

                        {/* Trash Toggle */}
                        {canManage && (
                            <Link
                                href={route('dashboard.pengurus', { trash: showTrash ? undefined : 1 })}
                                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs sm:text-sm font-semibold border transition ${
                                    showTrash
                                        ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                        : 'bg-[var(--surface)] text-[var(--text)] border-[var(--border)] hover:bg-[var(--surface-alt)]'
                                }`}
                            >
                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                <span>{showTrash ? 'Data Aktif' : 'Baru Dihapus'}</span>
                                {trashCount > 0 && (
                                    <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                        showTrash ? 'bg-white text-[var(--btn-primary)]' : 'bg-red-500 text-white'
                                    }`}>
                                        {trashCount}
                                    </span>
                                )}
                            </Link>
                        )}
                    </div>
                </div>

                {/* Flash Messages */}
                {pageProps.flash?.success && (
                    <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center justify-between shadow-sm animate-fade-in">
                        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
                            <svg className="w-5 h-5 text-emerald-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                            </svg>
                            <span>{pageProps.flash.success}</span>
                        </div>
                    </div>
                )}
                {pageProps.flash?.error && (
                    <div className="p-4 bg-red-50 border border-red-200 text-red-800 rounded-2xl flex items-center justify-between shadow-sm animate-fade-in">
                        <div className="flex items-center gap-2.5 text-xs sm:text-sm font-medium">
                            <svg className="w-5 h-5 text-red-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>{pageProps.flash.error}</span>
                        </div>
                    </div>
                )}

                {/* Mentor / Pembina Notice */}
                {!canManage && (
                    <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3 text-amber-900">
                        <svg className="w-5 h-5 shrink-0 text-amber-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <div className="text-xs sm:text-sm">
                            <span className="font-bold">Akses Peninjauan (Mentor / Pembina):</span> Anda dapat melihat seluruh susunan pengurus organisasi dan mengunduh berkas laporan dalam format Excel. Penambahan, pengubahan, dan penghapusan data pengurus hanya dapat dilakukan oleh Pengurus Inti atau Administrator.
                        </div>
                    </div>
                )}

                {/* Statistics Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl p-4 shadow-sm">
                        <div className="text-xs text-[var(--text-secondary)] font-medium">Total Pengurus</div>
                        <div className="text-2xl font-bold font-serif text-[var(--btn-primary)] mt-1">{stats.total_pengurus}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                            {stats.total_aktif ?? 0} Aktif • {stats.total_pasif ?? 0} Pasif
                        </div>
                    </div>
                    <div className="bg-[var(--surface)] border border-emerald-200/60 rounded-2xl p-4 shadow-sm">
                        <div className="text-xs text-emerald-800 font-medium">Pengurus Aktif</div>
                        <div className="text-2xl font-bold font-serif text-emerald-600 mt-1">{stats.total_aktif ?? 0}</div>
                        <div className="text-[11px] text-emerald-700/80 mt-1">Akun aktif & bertugas</div>
                    </div>
                    <div className="bg-[var(--surface)] border border-amber-200/60 rounded-2xl p-4 shadow-sm">
                        <div className="text-xs text-amber-800 font-medium">Pengurus Pasif</div>
                        <div className="text-2xl font-bold font-serif text-amber-600 mt-1">{stats.total_pasif ?? 0}</div>
                        <div className="text-[11px] text-amber-700/80 mt-1">Akun dinonaktifkan</div>
                    </div>
                    <div className="bg-[var(--surface)] border border-gray-200/60 rounded-2xl p-4 shadow-sm">
                        <div className="text-xs text-gray-700 font-medium">Pengurus Lengser</div>
                        <div className="text-2xl font-bold font-serif text-gray-600 mt-1">{stats.total_lengser ?? 0}</div>
                        <div className="text-[11px] text-gray-500 mt-1">Masa bakti selesai</div>
                    </div>
                    <div className="bg-[var(--surface)] border border-amber-200/60 rounded-2xl p-4 shadow-sm">
                        <div className="text-xs text-amber-800 font-medium">Divisi Inti</div>
                        <div className="text-2xl font-bold font-serif text-amber-600 mt-1">{stats.divisi_inti}</div>
                        <div className="text-[11px] text-amber-700/80 mt-1">Ketua, BPH, OSIS</div>
                    </div>
                    <div className="bg-[var(--surface)] border border-indigo-200/60 rounded-2xl p-4 shadow-sm">
                        <div className="text-xs text-indigo-800 font-medium">Divisi Lainnya</div>
                        <div className="text-2xl font-bold font-serif text-indigo-600 mt-1">
                            {(stats.divisi_media || 0) + (stats.divisi_acara || 0) + (stats.divisi_pendidikan || 0) + (stats.divisi_humas || 0)}
                        </div>
                        <div className="text-[11px] text-indigo-700/80 mt-1">Media, Acara, Pend, Humas</div>
                    </div>
                </div>

                {/* Filters & Search */}
                <div className="space-y-3">
                    {/* Divisi Tabs */}
                    <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                            <button
                                type="button"
                                onClick={() => handleFilterDivisi('')}
                                className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                                    !divisiFilter
                                        ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] shadow-sm'
                                        : 'bg-[var(--surface-alt)] text-[var(--text-secondary)] hover:bg-[var(--surface)]-variant/30'
                                }`}
                            >
                                Semua Divisi
                            </button>
                            {DIVISI_OPTIONS.map((div) => (
                                <button
                                    key={div}
                                    type="button"
                                    onClick={() => handleFilterDivisi(div)}
                                    className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                                        divisiFilter === div
                                            ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] shadow-sm'
                                            : 'bg-[var(--surface-alt)] text-[var(--text-secondary)] hover:bg-[var(--surface)]-variant/30'
                                    }`}
                                >
                                    {div}
                                </button>
                            ))}
                        </div>

                        {/* Filter Angkatan, Sort & Search Form */}
                        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                            <select
                                value={jurusanFilter}
                                onChange={(e) => handleFilterJurusan(e.target.value)}
                                aria-label="Filter Berdasarkan Jurusan"
                                className="px-3 py-1.5 text-xs sm:text-sm bg-[var(--surface)] rounded-xl border border-[var(--border)] text-[var(--text)] font-semibold focus:border-[var(--btn-primary)] focus:ring-1 focus:ring-primary outline-none shadow-xs"
                            >
                                <option value="">Semua Jurusan</option>
                                {jurusanOptions.map((j) => (
                                    <option key={j.id} value={j.label}>
                                        {j.label}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={angkatanFilter}
                                onChange={(e) => handleFilterAngkatan(e.target.value)}
                                aria-label="Filter Berdasarkan Angkatan"
                                className="px-3 py-1.5 text-xs sm:text-sm bg-[var(--surface)] rounded-xl border border-[var(--border)] text-[var(--text)] font-semibold focus:border-[var(--btn-primary)] focus:ring-1 focus:ring-primary outline-none shadow-xs"
                            >
                                <option value="">Semua Angkatan</option>
                                {angkatanOptions.map((ang) => (
                                    <option key={ang} value={ang}>
                                        Angkatan {ang} {ang === '51' ? '(Masa Bakti 2026)' : ''}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={sortFilter}
                                onChange={(e) => handleFilterSort(e.target.value)}
                                aria-label="Urutkan Data Pengurus"
                                className="px-3 py-1.5 text-xs sm:text-sm bg-[var(--surface)] rounded-xl border border-[var(--border)] text-[var(--text)] font-semibold focus:border-[var(--btn-primary)] focus:ring-1 focus:ring-primary outline-none shadow-xs"
                            >
                                <option value="latest">Terbaru</option>
                                <option value="oldest">Terlama</option>
                                <option value="name_asc">Nama (A - Z)</option>
                                <option value="name_desc">Nama (Z - A)</option>
                                <option value="divisi_asc">Divisi (A - Z)</option>
                                <option value="divisi_desc">Divisi (Z - A)</option>
                                <option value="status">Status</option>
                            </select>

                            <form onSubmit={handleSearch} className="flex gap-2">
                                <div className="relative flex-1 sm:w-64">
                                    <input
                                        type="text"
                                        placeholder="Cari nama, jabatan, email..."
                                        value={search}
                                        onChange={(e) => setSearch(e.target.value)}
                                        className="w-full pl-9 pr-3 py-1.5 text-xs sm:text-sm bg-[var(--surface)] rounded-xl border border-[var(--border)] focus:border-[var(--btn-primary)] focus:ring-1 focus:ring-primary outline-none"
                                    />
                                    <svg className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                                    </svg>
                                </div>
                                <button
                                    type="submit"
                                    className="px-3 py-1.5 bg-[var(--surface-alt)] hover:bg-[var(--surface)]-variant/30 text-[var(--text)] text-xs sm:text-sm font-semibold rounded-xl border border-[var(--border)] transition"
                                >
                                    Cari
                                </button>
                            </form>
                        </div>
                    </div>

                    {/* Status Tabs */}
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-1 border-t border-[var(--border)]">
                        <span className="text-xs font-semibold text-[var(--text-secondary)] mr-1">Status Keaktifan:</span>
                        <button
                            type="button"
                            onClick={() => handleFilterStatus('')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition ${
                                !statusFilter
                                    ? 'bg-on-surface text-surface font-semibold shadow-xs'
                                    : 'bg-[var(--surface-alt)] text-[var(--text-secondary)] hover:bg-[var(--surface)]-variant/30'
                            }`}
                        >
                            Semua
                        </button>
                        <button
                            type="button"
                            onClick={() => handleFilterStatus('aktif')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition flex items-center gap-1.5 ${
                                statusFilter === 'aktif'
                                    ? 'bg-emerald-600 text-white font-semibold shadow-xs'
                                    : 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                            }`}
                        >
                            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                            <span>Aktif ({stats.total_aktif ?? 0})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleFilterStatus('pasif')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition flex items-center gap-1.5 ${
                                statusFilter === 'pasif'
                                    ? 'bg-amber-600 text-white font-semibold shadow-xs'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                            }`}
                        >
                            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                            <span>Pasif / Nonaktif ({stats.total_pasif ?? 0})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleFilterStatus('lengser')}
                            className={`px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap transition flex items-center gap-1.5 ${
                                statusFilter === 'lengser'
                                    ? 'bg-gray-700 text-white font-semibold shadow-xs'
                                    : 'bg-gray-100 text-gray-700 border border-gray-300 hover:bg-gray-200'
                            }`}
                        >
                            <span className="w-2 h-2 rounded-full bg-gray-400"></span>
                            <span>Lengser ({stats.total_lengser ?? 0})</span>
                        </button>
                    </div>
                </div>

                {/* Table Data */}
                <div className="bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="bg-[var(--surface-alt)]/60 text-[var(--text-secondary)] border-b border-[var(--border)]">
                                <tr>
                                    <th className="py-3.5 px-4 font-semibold w-12 text-center">No.</th>
                                    <th
                                        className="py-3.5 px-4 font-semibold cursor-pointer hover:text-[var(--text)] select-none"
                                        onClick={() => {
                                            const next = sortFilter === 'name_asc' ? 'name_desc' : 'name_asc';
                                            handleFilterSort(next);
                                        }}
                                        title="Urutkan berdasarkan nama"
                                    >
                                        <div className="flex items-center gap-1">
                                            <span>Pengurus</span>
                                            <span className="material-symbols-outlined text-[14px]">
                                                {sortFilter === 'name_asc' ? 'arrow_upward' : sortFilter === 'name_desc' ? 'arrow_downward' : 'unfold_more'}
                                            </span>
                                        </div>
                                    </th>
                                    <th
                                        className="py-3.5 px-4 font-semibold cursor-pointer hover:text-[var(--text)] select-none"
                                        onClick={() => {
                                            const next = sortFilter === 'divisi_asc' ? 'divisi_desc' : 'divisi_asc';
                                            handleFilterSort(next);
                                        }}
                                        title="Urutkan berdasarkan divisi"
                                    >
                                        <div className="flex items-center gap-1">
                                            <span>Divisi & Jabatan</span>
                                            <span className="material-symbols-outlined text-[14px]">
                                                {sortFilter === 'divisi_asc' ? 'arrow_upward' : sortFilter === 'divisi_desc' ? 'arrow_downward' : 'unfold_more'}
                                            </span>
                                        </div>
                                    </th>
                                    <th className="py-3.5 px-4 font-semibold">Status Akun</th>
                                    <th className="py-3.5 px-4 font-semibold">Jurusan & Angkatan</th>
                                    <th className="py-3.5 px-4 font-semibold">Kontak (WhatsApp)</th>
                                    <th className="py-3.5 px-4 font-semibold text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-surface-variant/20 text-[var(--text)]">
                                {pengurusList.data.length > 0 ? (
                                    pengurusList.data.map((item, index) => {
                                        const statusInfo = getStatusBadge(item.anggota_profile?.status);
                                        return (
                                            <tr key={item.id} className="hover:bg-[var(--surface-alt)]/30 transition">
                                                <td className="py-3.5 px-4 text-center text-xs font-semibold text-[var(--text-secondary)]">
                                                    {(pengurusList.from || 1) + index}
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-3">
                                                        {item.avatar_url ? (
                                                            <img
                                                                src={item.avatar_url}
                                                                alt={item.name}
                                                                className="w-10 h-10 rounded-full object-cover border border-[var(--border)] shrink-0"
                                                            />
                                                        ) : (
                                                            <div className="w-10 h-10 rounded-full bg-[var(--btn-primary)]/10 text-[var(--btn-primary)] font-bold flex items-center justify-center shrink-0 uppercase">
                                                                {item.name.substring(0, 2)}
                                                            </div>
                                                        )}
                                                        <div>
                                                            <div className="font-semibold text-[var(--text)]">{item.name}</div>
                                                            <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-2">
                                                                <span>@{item.username || '-'}</span>
                                                                <span>•</span>
                                                                <span>{item.email}</span>
                                                            </div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <div className="flex flex-col gap-1 items-start">
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold border ${getDivisiBadgeColor(item.anggota_profile?.divisi)}`}>
                                                                {item.anggota_profile?.divisi || 'Media'}
                                                            </span>
                                                            {(typeof item.role === 'string' ? item.role : item.role?.value) === 'admin' && (
                                                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-300">
                                                                    Admin
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="font-medium text-xs text-[var(--text)]">
                                                            {item.anggota_profile?.jabatan || 'Anggota'}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border ${statusInfo.color}`}>
                                                            <span className={`w-2 h-2 rounded-full ${statusInfo.dot}`}></span>
                                                            <span>{statusInfo.label}</span>
                                                        </span>
                                                        {canManage && !showTrash && (
                                                            <button
                                                                type="button"
                                                                onClick={() => openStatusChange(item)}
                                                                className="p-1 text-[var(--text-secondary)] hover:text-[var(--btn-primary)] hover:bg-[var(--surface-alt)] rounded-md transition"
                                                                title="Ubah Status Keaktifan Akun"
                                                            >
                                                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                                                                </svg>
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    <div className="text-[var(--text)] font-medium">
                                                        {item.anggota_profile?.jurusan || '-'}
                                                        {formatKelasWithJurusan(item.anggota_profile?.kelas, item.anggota_profile?.jurusan) && (
                                                            <span className="ml-1.5 text-xs font-semibold text-[var(--btn-primary)]">
                                                                • {formatKelasWithJurusan(item.anggota_profile?.kelas, item.anggota_profile?.jurusan)}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-[11px] text-[var(--text-secondary)] flex items-center gap-1.5 flex-wrap mt-0.5">
                                                        <span className="font-bold text-[var(--btn-primary)] bg-[var(--btn-primary)]/10 px-1.5 py-0.5 rounded">
                                                            {item.anggota_profile?.angkatan_fktp
                                                                ? `Angkatan ${item.anggota_profile.angkatan_fktp} (@${item.anggota_profile.angkatan_sekolah || item.anggota_profile.angkatan || '51'})`
                                                                : `Angkatan @${item.anggota_profile?.angkatan_sekolah || item.anggota_profile?.angkatan || '51'}`}
                                                        </span>
                                                        {item.anggota_profile?.tahun_kelulusan && (
                                                            <span>• Lulus {item.anggota_profile.tahun_kelulusan}</span>
                                                        )}
                                                    </div>
                                                </td>
                                                <td className="py-3.5 px-4">
                                                    {item.no_hp ? (
                                                        <a
                                                            href={`https://wa.me/${item.no_hp.replace(/[^0-9]/g, '')}`}
                                                            target="_blank"
                                                            rel="noreferrer"
                                                            className="text-emerald-700 hover:underline flex items-center gap-1 font-medium text-xs"
                                                        >
                                                            <span>{item.no_hp}</span>
                                                        </a>
                                                    ) : (
                                                        <span className="text-[var(--text-secondary)]">-</span>
                                                    )}
                                                </td>
                                                <td className="py-3.5 px-4 text-right">
                                                    {showTrash ? (
                                                        <div className="flex items-center justify-end gap-1.5 whitespace-nowrap">
                                                            <button
                                                                onClick={() => handleRestore(item.id)}
                                                                className="px-2 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md transition"
                                                                title="Pulihkan data pengurus"
                                                            >
                                                                Pulihkan
                                                            </button>
                                                            <button
                                                                onClick={() => confirmDelete(item, true)}
                                                                className="px-2 py-1 text-[11px] font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-md transition"
                                                                title="Hapus permanen dari sistem"
                                                            >
                                                                Hapus
                                                            </button>
                                                        </div>
                                                    ) : canManage ? (
                                                        <div className="flex items-center justify-end gap-2">
                                                            <button
                                                                onClick={() => openEdit(item)}
                                                                className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--btn-primary)] hover:bg-[var(--surface-alt)] rounded-lg transition"
                                                                title="Edit Pengurus"
                                                            >
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                                                                </svg>
                                                            </button>
                                                            <button
                                                                onClick={() => confirmDelete(item, false)}
                                                                className="p-1.5 text-[var(--text-secondary)] hover:text-red-600 hover:bg-red-50 rounded-lg transition"
                                                                title="Pindahkan ke Baru Dihapus"
                                                            >
                                                                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                                                </svg>
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-[11px] text-[var(--text-secondary)] italic">
                                                            Lihat Saja
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-[var(--text-secondary)]">
                                            <div className="flex flex-col items-center justify-center">
                                                <svg className="w-12 h-12 text-[var(--text-secondary)]/40 mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                                                </svg>
                                                <p className="font-semibold text-sm">Tidak ada data pengurus ditemukan.</p>
                                                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                                                    {search || divisiFilter || statusFilter ? 'Coba ubah kriteria pencarian atau filter divisi/status.' : 'Tambahkan data pengurus baru atau impor dari berkas Excel/Docs.'}
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {pengurusList.links && pengurusList.links.length > 3 && (
                        <div className="p-4 border-t border-[var(--border)] flex items-center justify-between text-xs text-[var(--text-secondary)]">
                            <div>
                                Menampilkan {pengurusList.data.length} dari {pengurusList.total} data pengurus
                            </div>
                            <div className="flex gap-1">
                                {pengurusList.links.map((link, i) => (
                                    <Link
                                        key={i}
                                        href={link.url || '#'}
                                        preserveState
                                        className={`px-3 py-1.5 rounded-lg font-medium transition ${
                                            link.active
                                                ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)]'
                                                : link.url
                                                ? 'hover:bg-[var(--surface-alt)] text-[var(--text)]'
                                                : 'opacity-40 cursor-not-allowed'
                                        }`}
                                        dangerouslySetInnerHTML={{ __html: link.label }}
                                    />
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Create Pengurus Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-[var(--surface)] rounded-2xl w-full max-w-lg border border-[var(--border)] shadow-xl overflow-hidden">
                        <div className="p-5 border-b border-[var(--border)] flex justify-between items-center">
                            <h3 className="font-serif font-bold text-lg text-[var(--text)]">Tambah Pengurus Baru</h3>
                            <button
                                onClick={() => setShowCreateModal(false)}
                                className="text-[var(--text-secondary)] hover:text-[var(--text)]"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
                            {/* Error Summary Banner */}
                            {Object.keys(createForm.errors).length > 0 && (
                                <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 animate-fade-in">
                                    <div className="font-semibold flex items-center gap-1.5 mb-1 text-red-800">
                                        <svg className="w-4 h-4 text-red-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <span>Gagal menyimpan data pengurus, periksa data berikut:</span>
                                    </div>
                                    <ul className="list-disc list-inside space-y-0.5 ml-1 text-[11px]">
                                        {Object.entries(createForm.errors).map(([field, err]) => (
                                            <li key={field}>{err}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Member Assignment Selector (Prefill) */}
                            {anggotaOptions.length > 0 && (
                                <div className="p-3 bg-[var(--btn-primary)]/5 border border-[var(--btn-primary)]/20 rounded-xl">
                                    <label className="block text-xs font-semibold text-[var(--btn-primary)] mb-1">
                                        Tugaskan dari Anggota Terdaftar (Opsional)
                                    </label>
                                    <select
                                        className="w-full text-xs bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                        defaultValue=""
                                        onChange={(e) => {
                                            const selected = anggotaOptions.find((a) => a.id === Number(e.target.value));
                                            if (selected) {
                                                const normJur = normalizeJurusanValue(selected.jurusan);
                                                const angSek = selected.angkatan || '51';
                                                createForm.setData({
                                                    ...createForm.data,
                                                    name: selected.name,
                                                    email: selected.email,
                                                    no_hp: selected.no_hp || '',
                                                    kelas: selected.kelas && selected.kelas !== '-' ? selected.kelas : 'A',
                                                    jurusan: normJur,
                                                    angkatan_sekolah: angSek,
                                                    angkatan_fktp: selected.angkatan_fktp || '',
                                                    tahun_kelulusan: selected.tahun_kelulusan || computeKelulusan(normJur, angSek),
                                                    tanggal_lahir: selected.tanggal_lahir || '',
                                                    keahlian: selected.keahlian || '',
                                                });
                                                if (selected.avatar_url && !createForm.data.foto) {
                                                    setCreatePhotoPreview(selected.avatar_url);
                                                }
                                            }
                                        }}
                                    >
                                        <option value="">-- Pilih Anggota atau Input Manual Baru --</option>
                                        {anggotaOptions.map((opt) => (
                                            <option key={opt.id} value={opt.id}>
                                                {opt.name} ({opt.email}) {opt.jurusan ? `- ${opt.jurusan}` : ''}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="text-[10px] text-[var(--text-secondary)]/80 mt-1">
                                        Memilih anggota akan otomatis mengisi nama, email, no. WhatsApp, jurusan, dan angkatan.
                                    </p>
                                </div>
                            )}

                            {/* Foto Profil Pengurus */}
                            <div className="p-3.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border)]">
                                <label className="block text-xs font-semibold text-[var(--text)] mb-2">
                                    Foto Profil Pengurus (Tampil di Halaman Tentang Kepengurusan)
                                </label>
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-20 rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden flex items-center justify-center shrink-0">
                                        {createPhotoPreview ? (
                                            <img src={createPhotoPreview} alt="Preview Foto" className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-[10px] text-[var(--text-secondary)] text-center px-1">Belum ada foto</span>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0 space-y-2">
                                        <input
                                            ref={createPhotoRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={handleCreatePhotoChange}
                                            className="w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[var(--border)] file:text-xs file:font-semibold file:bg-[var(--bg)] file:text-[var(--text)] hover:file:border-[var(--btn-primary)] cursor-pointer"
                                        />
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-[11px] text-[var(--text-secondary)]">Format JPG, PNG, atau WEBP. Maks 5 MB.</p>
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
                                {createForm.errors.foto && <div className="text-red-500 text-xs mt-1.5">{createForm.errors.foto}</div>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text)] mb-1">Nama Lengkap *</label>
                                <input
                                    type="text"
                                    required
                                    value={createForm.data.name}
                                    onChange={(e) => createForm.setData('name', e.target.value)}
                                    placeholder="Contoh: Muhammad Farhan"
                                    className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                />
                                {createForm.errors.name && <div className="text-red-500 text-xs mt-1">{createForm.errors.name}</div>}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Email *</label>
                                    <input
                                        type="email"
                                        required
                                        value={createForm.data.email}
                                        onChange={(e) => createForm.setData('email', e.target.value)}
                                        placeholder="farhan@fktp.sch.id"
                                        className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {createForm.errors.email && <div className="text-red-500 text-xs mt-1">{createForm.errors.email}</div>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">No. WhatsApp</label>
                                    <input
                                        type="text"
                                        value={createForm.data.no_hp}
                                        onChange={(e) => createForm.setData('no_hp', e.target.value)}
                                        placeholder="081234567890"
                                        className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {createForm.errors.no_hp && <div className="text-red-500 text-xs mt-1">{createForm.errors.no_hp}</div>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Divisi *</label>
                                    <select
                                        value={createForm.data.divisi}
                                        onChange={(e) => {
                                            const newDiv = e.target.value;
                                            createForm.setData({
                                                ...createForm.data,
                                                divisi: newDiv,
                                                jabatan: newDiv === 'Inti' ? 'Ketua' : 'Koordinator Divisi',
                                            });
                                        }}
                                        className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    >
                                        {DIVISI_OPTIONS.map((div) => (
                                            <option key={div} value={div}>{div}</option>
                                        ))}
                                    </select>
                                    {createForm.data.divisi === 'Inti' && (
                                        <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
                                            Pengurus Inti otomatis mendapat hak akses Admin.
                                        </p>
                                    )}
                                    {createForm.errors.divisi && <div className="text-red-500 text-xs mt-1">{createForm.errors.divisi}</div>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Jabatan *</label>
                                    <select
                                        value={createForm.data.jabatan}
                                        onChange={(e) => createForm.setData('jabatan', e.target.value)}
                                        className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    >
                                        {createForm.data.divisi === 'Inti'
                                            ? [
                                                  ...JABATAN_INTI,
                                                  ...(isAdmin &&
                                                  createForm.data.angkatan_sekolah === '51' &&
                                                  (createForm.data.angkatan_fktp === '' || createForm.data.angkatan_fktp === '1')
                                                      ? ['Koordinator Angkatan (Koang)']
                                                      : []),
                                              ].map((jab) => (
                                                  <option key={jab} value={jab}>{jab}</option>
                                              ))
                                            : JABATAN_NON_INTI.map((jab) => (
                                                  <option key={jab} value={jab}>{jab}</option>
                                              ))}
                                    </select>
                                    {createForm.errors.jabatan && <div className="text-red-500 text-xs mt-1">{createForm.errors.jabatan}</div>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Jurusan *</label>
                                    <select
                                        required
                                        value={createForm.data.jurusan}
                                        onChange={(e) => {
                                            const jurVal = e.target.value;
                                            createForm.setData((prev) => ({
                                                ...prev,
                                                jurusan: jurVal,
                                                tahun_kelulusan: computeKelulusan(jurVal, prev.angkatan_sekolah),
                                            }));
                                        }}
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    >
                                        <option value="">-- Pilih Jurusan --</option>
                                        {jurusanOptions.map((j) => (
                                            <option key={j.id} value={j.label}>
                                                {j.label}
                                            </option>
                                        ))}
                                    </select>
                                    {createForm.errors.jurusan && <div className="text-red-500 text-xs mt-1">{createForm.errors.jurusan}</div>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Kelas *</label>
                                    <select
                                        required
                                        value={createForm.data.kelas}
                                        onChange={(e) => createForm.setData('kelas', e.target.value)}
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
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
                                    {createForm.errors.kelas && <div className="text-red-500 text-xs mt-1">{createForm.errors.kelas}</div>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Status Keaktifan *</label>
                                    <select
                                        value={createForm.data.status}
                                        onChange={(e) => createForm.setData('status', e.target.value)}
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none font-semibold"
                                    >
                                        <option value="aktif">Aktif</option>
                                        <option value="pasif">Pasif (Nonaktif)</option>
                                        <option value="lengser">Lengser</option>
                                    </select>
                                    {createForm.errors.status && <div className="text-red-500 text-xs mt-1">{createForm.errors.status}</div>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Angkatan Sekolah *</label>
                                    <select
                                        required
                                        value={createForm.data.angkatan_sekolah}
                                        onChange={(e) => {
                                            const angVal = e.target.value;
                                            createForm.setData((prev) => ({
                                                ...prev,
                                                angkatan_sekolah: angVal,
                                                jabatan: angVal !== '51' && prev.jabatan === 'Koordinator Angkatan (Koang)' ? 'Ketua' : prev.jabatan,
                                                tahun_kelulusan: computeKelulusan(prev.jurusan, angVal),
                                            }));
                                        }}
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    >
                                        {ANGKATAN_SEKOLAH_LIST.map((ang) => (
                                            <option key={ang} value={ang}>Angkatan @{ang}</option>
                                        ))}
                                    </select>
                                    {createForm.errors.angkatan_sekolah && <div className="text-red-500 text-xs mt-1">{createForm.errors.angkatan_sekolah}</div>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Angkatan FKTP (Opsional)</label>
                                    <select
                                        value={createForm.data.angkatan_fktp}
                                        onChange={(e) => createForm.setData('angkatan_fktp', e.target.value)}
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    >
                                        <option value="">-- Opsional --</option>
                                        {ANGKATAN_FKTP_LIST.map((ang) => (
                                            <option key={ang} value={ang}>Angkatan {ang}</option>
                                        ))}
                                    </select>
                                    {createForm.errors.angkatan_fktp && <div className="text-red-500 text-xs mt-1">{createForm.errors.angkatan_fktp}</div>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Tahun Kelulusan *</label>
                                    <input
                                        type="number"
                                        min={2026}
                                        max={2110}
                                        required
                                        value={createForm.data.tahun_kelulusan}
                                        onChange={(e) => createForm.setData('tahun_kelulusan', e.target.value)}
                                        placeholder="2029 / 2030"
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {createForm.errors.tahun_kelulusan && <div className="text-red-500 text-xs mt-1">{createForm.errors.tahun_kelulusan}</div>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Tanggal Lahir (Opsional)</label>
                                    <input
                                        type="date"
                                        value={createForm.data.tanggal_lahir}
                                        onChange={(e) => createForm.setData('tanggal_lahir', e.target.value)}
                                        className="w-full text-sm bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {createForm.errors.tanggal_lahir && <div className="text-red-500 text-xs mt-1">{createForm.errors.tanggal_lahir}</div>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Keahlian Utama (Pisahkan koma)</label>
                                    <input
                                        type="text"
                                        value={createForm.data.keahlian}
                                        onChange={(e) => createForm.setData('keahlian', e.target.value)}
                                        placeholder="Contoh: Desain Grafis, Public Speaking"
                                        className="w-full text-sm bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {createForm.errors.keahlian && <div className="text-red-500 text-xs mt-1">{createForm.errors.keahlian}</div>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Username (Opsional)</label>
                                    <input
                                        type="text"
                                        value={createForm.data.username}
                                        onChange={(e) => createForm.setData('username', e.target.value)}
                                        placeholder="Otomatis jika dikosongkan"
                                        className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {createForm.errors.username && <div className="text-red-500 text-xs mt-1">{createForm.errors.username}</div>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Password (Opsional)</label>
                                    <PasswordInput
                                        value={createForm.data.password}
                                        onChange={(e) => createForm.setData('password', e.target.value)}
                                        placeholder="Otomatis jika dikosongkan"
                                        className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {createForm.errors.password && <div className="text-red-500 text-xs mt-1">{createForm.errors.password}</div>}
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border)]">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="px-4 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] rounded-xl transition"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={createForm.processing}
                                    className="px-4 py-2 text-sm font-semibold text-[var(--btn-primary-text)] bg-[var(--btn-primary)] hover:bg-[var(--btn-primary)]/90 rounded-xl transition shadow-sm disabled:opacity-50"
                                >
                                    {createForm.processing ? 'Menyimpan...' : 'Simpan Pengurus'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Pengurus Modal */}
            {showEditModal && editingItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-[var(--surface)] rounded-2xl w-full max-w-lg border border-[var(--border)] shadow-xl overflow-hidden">
                        <div className="p-5 border-b border-[var(--border)] flex justify-between items-center">
                            <h3 className="font-serif font-bold text-lg text-[var(--text)]">Edit Data Pengurus</h3>
                            <button
                                onClick={() => setShowEditModal(false)}
                                className="text-[var(--text-secondary)] hover:text-[var(--text)]"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={handleEditSubmit} className="p-5 space-y-4 max-h-[80vh] overflow-y-auto">
                            {/* Error Summary Banner */}
                            {Object.keys(editForm.errors).length > 0 && (
                                <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 animate-fade-in">
                                    <div className="font-semibold flex items-center gap-1.5 mb-1 text-red-800">
                                        <svg className="w-4 h-4 text-red-600 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                                        </svg>
                                        <span>Gagal memperbarui data pengurus, periksa data berikut:</span>
                                    </div>
                                    <ul className="list-disc list-inside space-y-0.5 ml-1 text-[11px]">
                                        {Object.entries(editForm.errors).map(([field, err]) => (
                                            <li key={field}>{err}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {/* Foto Profil Pengurus */}
                            <div className="p-3.5 rounded-xl bg-[var(--surface-alt)] border border-[var(--border)]">
                                <label className="block text-xs font-semibold text-[var(--text)] mb-2">
                                    Foto Profil Pengurus (Tampil di Halaman Tentang Kepengurusan)
                                </label>
                                <div className="flex items-center gap-4">
                                    <div className="w-16 h-20 rounded-lg border border-[var(--border)] bg-[var(--bg)] overflow-hidden flex items-center justify-center shrink-0">
                                        {editPhotoPreview ? (
                                            <img src={editPhotoPreview} alt="Preview Foto" className="w-full h-full object-cover" />
                                        ) : (
                                            <span className="text-[10px] text-[var(--text-secondary)] text-center px-1">Belum ada foto</span>
                                        )}
                                    </div>
                                    <div className="flex-1 min-w-0 space-y-2">
                                        <input
                                            ref={editPhotoRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={handleEditPhotoChange}
                                            className="w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border file:border-[var(--border)] file:text-xs file:font-semibold file:bg-[var(--bg)] file:text-[var(--text)] hover:file:border-[var(--btn-primary)] cursor-pointer"
                                        />
                                        <div className="flex items-center justify-between gap-2">
                                            <p className="text-[11px] text-[var(--text-secondary)]">Unggah gambar baru untuk mengganti foto (JPG/PNG/WEBP, maks 5 MB).</p>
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
                                {editForm.errors.foto && <div className="text-red-500 text-xs mt-1.5">{editForm.errors.foto}</div>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text)] mb-1">Nama Lengkap *</label>
                                <input
                                    type="text"
                                    required
                                    value={editForm.data.name}
                                    onChange={(e) => editForm.setData('name', e.target.value)}
                                    className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                />
                                {editForm.errors.name && <div className="text-red-500 text-xs mt-1">{editForm.errors.name}</div>}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Email *</label>
                                    <input
                                        type="email"
                                        required
                                        value={editForm.data.email}
                                        onChange={(e) => editForm.setData('email', e.target.value)}
                                        className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {editForm.errors.email && <div className="text-red-500 text-xs mt-1">{editForm.errors.email}</div>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">No. WhatsApp</label>
                                    <input
                                        type="text"
                                        value={editForm.data.no_hp}
                                        onChange={(e) => editForm.setData('no_hp', e.target.value)}
                                        className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {editForm.errors.no_hp && <div className="text-red-500 text-xs mt-1">{editForm.errors.no_hp}</div>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Divisi *</label>
                                    <select
                                        value={editForm.data.divisi}
                                        onChange={(e) => {
                                            const newDiv = e.target.value;
                                            editForm.setData({
                                                ...editForm.data,
                                                divisi: newDiv,
                                                jabatan: newDiv === 'Inti' ? 'Ketua' : 'Koordinator Divisi',
                                            });
                                        }}
                                        className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    >
                                        {DIVISI_OPTIONS.map((div) => (
                                            <option key={div} value={div}>{div}</option>
                                        ))}
                                    </select>
                                    {editForm.data.divisi === 'Inti' && (
                                        <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1 font-medium">
                                            Pengurus Inti otomatis mendapat hak akses Admin.
                                        </p>
                                    )}
                                    {editForm.errors.divisi && <div className="text-red-500 text-xs mt-1">{editForm.errors.divisi}</div>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Jabatan *</label>
                                    <select
                                        value={editForm.data.jabatan}
                                        onChange={(e) => editForm.setData('jabatan', e.target.value)}
                                        className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    >
                                        {editForm.data.divisi === 'Inti'
                                            ? [
                                                  ...JABATAN_INTI,
                                                  ...(isAdmin &&
                                                  editForm.data.angkatan_sekolah === '51' &&
                                                  (editForm.data.angkatan_fktp === '' || editForm.data.angkatan_fktp === '1')
                                                      ? ['Koordinator Angkatan (Koang)']
                                                      : []),
                                              ].map((jab) => (
                                                  <option key={jab} value={jab}>{jab}</option>
                                              ))
                                            : JABATAN_NON_INTI.map((jab) => (
                                                  <option key={jab} value={jab}>{jab}</option>
                                              ))}
                                    </select>
                                    {editForm.errors.jabatan && <div className="text-red-500 text-xs mt-1">{editForm.errors.jabatan}</div>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Jurusan *</label>
                                    <select
                                        required
                                        value={editForm.data.jurusan}
                                        onChange={(e) => {
                                            const jurVal = e.target.value;
                                            editForm.setData((prev) => ({
                                                ...prev,
                                                jurusan: jurVal,
                                                tahun_kelulusan: computeKelulusan(jurVal, prev.angkatan_sekolah),
                                            }));
                                        }}
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    >
                                        <option value="">-- Pilih Jurusan --</option>
                                        {editForm.data.jurusan &&
                                            !jurusanOptions.some((j) => j.label === editForm.data.jurusan) && (
                                                <option value={editForm.data.jurusan}>{editForm.data.jurusan}</option>
                                            )}
                                        {jurusanOptions.map((j) => (
                                            <option key={j.id} value={j.label}>
                                                {j.label}
                                            </option>
                                        ))}
                                    </select>
                                    {editForm.errors.jurusan && <div className="text-red-500 text-xs mt-1">{editForm.errors.jurusan}</div>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Kelas *</label>
                                    <select
                                        required
                                        value={editForm.data.kelas}
                                        onChange={(e) => editForm.setData('kelas', e.target.value)}
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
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
                                    {editForm.errors.kelas && <div className="text-red-500 text-xs mt-1">{editForm.errors.kelas}</div>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Status Keaktifan *</label>
                                    <select
                                        value={editForm.data.status}
                                        onChange={(e) => editForm.setData('status', e.target.value)}
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none font-semibold"
                                    >
                                        <option value="aktif">Aktif</option>
                                        <option value="pasif">Pasif (Nonaktif)</option>
                                        <option value="lengser">Lengser</option>
                                    </select>
                                    {editForm.errors.status && <div className="text-red-500 text-xs mt-1">{editForm.errors.status}</div>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Angkatan Sekolah *</label>
                                    <select
                                        required
                                        value={editForm.data.angkatan_sekolah}
                                        onChange={(e) => {
                                            const angVal = e.target.value;
                                            editForm.setData((prev) => ({
                                                ...prev,
                                                angkatan_sekolah: angVal,
                                                jabatan: angVal !== '51' && prev.jabatan === 'Koordinator Angkatan (Koang)' ? 'Ketua' : prev.jabatan,
                                                tahun_kelulusan: computeKelulusan(prev.jurusan, angVal),
                                            }));
                                        }}
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    >
                                        {ANGKATAN_SEKOLAH_LIST.map((ang) => (
                                            <option key={ang} value={ang}>Angkatan @{ang}</option>
                                        ))}
                                    </select>
                                    {editForm.errors.angkatan_sekolah && <div className="text-red-500 text-xs mt-1">{editForm.errors.angkatan_sekolah}</div>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Angkatan FKTP (Opsional)</label>
                                    <select
                                        value={editForm.data.angkatan_fktp}
                                        onChange={(e) => editForm.setData('angkatan_fktp', e.target.value)}
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    >
                                        <option value="">-- Opsional --</option>
                                        {ANGKATAN_FKTP_LIST.map((ang) => (
                                            <option key={ang} value={ang}>Angkatan {ang}</option>
                                        ))}
                                    </select>
                                    {editForm.errors.angkatan_fktp && <div className="text-red-500 text-xs mt-1">{editForm.errors.angkatan_fktp}</div>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Tahun Kelulusan *</label>
                                    <input
                                        type="number"
                                        min={2026}
                                        max={2110}
                                        required
                                        value={editForm.data.tahun_kelulusan}
                                        onChange={(e) => editForm.setData('tahun_kelulusan', e.target.value)}
                                        placeholder="2029 / 2030"
                                        className="w-full text-sm bg-[var(--surface)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {editForm.errors.tahun_kelulusan && <div className="text-red-500 text-xs mt-1">{editForm.errors.tahun_kelulusan}</div>}
                                </div>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Tanggal Lahir (Opsional)</label>
                                    <input
                                        type="date"
                                        value={editForm.data.tanggal_lahir}
                                        onChange={(e) => editForm.setData('tanggal_lahir', e.target.value)}
                                        className="w-full text-sm bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {editForm.errors.tanggal_lahir && <div className="text-red-500 text-xs mt-1">{editForm.errors.tanggal_lahir}</div>}
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text)] mb-1">Keahlian Utama (Pisahkan koma)</label>
                                    <input
                                        type="text"
                                        value={editForm.data.keahlian}
                                        onChange={(e) => editForm.setData('keahlian', e.target.value)}
                                        placeholder="Contoh: Desain Grafis, Public Speaking"
                                        className="w-full text-sm bg-[var(--bg)] border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                    />
                                    {editForm.errors.keahlian && <div className="text-red-500 text-xs mt-1">{editForm.errors.keahlian}</div>}
                                </div>
                            </div>

                            <div className="pt-2 border-t border-[var(--border)]">
                                <label className="block text-xs font-semibold text-[var(--text)] mb-1">Reset Password (Opsional)</label>
                                <PasswordInput
                                    value={editForm.data.password}
                                    onChange={(e) => editForm.setData('password', e.target.value)}
                                    placeholder="Biarkan kosong jika tidak ingin mengubah password"
                                    className="w-full text-sm bg-[var(--surface-alt)]/50 border border-[var(--border)] rounded-xl px-3.5 py-2 text-[var(--text)] focus:border-[var(--btn-primary)] outline-none"
                                />
                                {editForm.errors.password && <div className="text-red-500 text-xs mt-1">{editForm.errors.password}</div>}
                            </div>

                            <div className="flex justify-end gap-2 pt-4 border-t border-[var(--border)]">
                                <button
                                    type="button"
                                    onClick={() => setShowEditModal(false)}
                                    className="px-4 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] rounded-xl transition"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editForm.processing}
                                    className="px-4 py-2 text-sm font-semibold text-[var(--btn-primary-text)] bg-[var(--btn-primary)] hover:bg-[var(--btn-primary)]/90 rounded-xl transition shadow-sm disabled:opacity-50"
                                >
                                    {editForm.processing ? 'Menyimpan...' : 'Perbarui Pengurus'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Import Pengurus Modal */}
            {showImportModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-[var(--surface)] rounded-2xl w-full max-w-md border border-[var(--border)] shadow-xl overflow-hidden">
                        <div className="p-5 border-b border-[var(--border)] flex justify-between items-center">
                            <div>
                                <h3 className="font-serif font-bold text-lg text-[var(--text)]">Impor Data Pengurus</h3>
                                <p className="text-xs text-[var(--text-secondary)] mt-0.5">Unggah berkas Excel (.xlsx, .csv) atau Word Docs (.docx)</p>
                            </div>
                            <button
                                onClick={() => setShowImportModal(false)}
                                className="text-[var(--text-secondary)] hover:text-[var(--text)]"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={handleImportSubmit} className="p-5 space-y-4">
                            {/* Download Templates Banner */}
                            <div className="p-3.5 bg-blue-50/70 border border-blue-200 rounded-xl space-y-2">
                                <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                                    <svg className="w-4 h-4 text-blue-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                    </svg>
                                    Unduh Template Standar:
                                </div>
                                <p className="text-[11px] text-blue-800/80 leading-relaxed">
                                    Gunakan template agar sistem dapat mengenali baris kolom nama, divisi, jabatan, kelas, dan kontak secara otomatis.
                                </p>
                                <div className="flex gap-2 pt-1">
                                    <a
                                        href={route('dashboard.pengurus.template', { format: 'csv' })}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 transition"
                                    >
                                        <span>Template Excel (.csv)</span>
                                    </a>
                                    <a
                                        href={route('dashboard.pengurus.template', { format: 'docx' })}
                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-800 bg-blue-100 hover:bg-blue-200 transition"
                                    >
                                        <span>Template Docs (.docx)</span>
                                    </a>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text)] mb-1">Pilih Berkas *</label>
                                <input
                                    type="file"
                                    required
                                    accept=".xlsx,.csv,.docx,.doc,.txt"
                                    onChange={(e) => importForm.setData('file', e.target.files ? e.target.files[0] : null)}
                                    className="w-full text-xs text-[var(--text)] file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[var(--btn-primary)]/10 file:text-[var(--btn-primary)] hover:file:bg-[var(--btn-primary)]/20 cursor-pointer border border-[var(--border)] rounded-xl p-2 bg-[var(--surface-alt)]/30"
                                />
                                {importForm.errors.file && (
                                    <div className="text-red-500 text-xs mt-1">{importForm.errors.file}</div>
                                )}
                            </div>

                            <div className="p-3 bg-amber-50 rounded-xl text-[11px] text-amber-800 border border-amber-200">
                                <strong>Catatan:</strong> Pengurus yang diimpor akan otomatis dibuatkan akun pengguna sistem (username & password acak) dan langsung dapat diekspor di menu Akun Anggota.
                            </div>

                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
                                <button
                                    type="button"
                                    onClick={() => setShowImportModal(false)}
                                    className="px-4 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] rounded-xl transition"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={importForm.processing || !importForm.data.file}
                                    className="px-4 py-2 text-sm font-semibold text-[var(--btn-primary-text)] bg-[var(--btn-primary)] hover:bg-[var(--btn-primary)]/90 rounded-xl transition shadow-sm disabled:opacity-50"
                                >
                                    {importForm.processing ? 'Memproses Impor...' : 'Mulai Impor Data'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Quick Status Change Modal */}
            {showStatusModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-[var(--surface)] rounded-2xl w-full max-w-md border border-[var(--border)] shadow-xl overflow-hidden">
                        <div className="p-5 border-b border-[var(--border)] flex justify-between items-center">
                            <div>
                                <h3 className="font-serif font-bold text-lg text-[var(--text)]">Ubah Status Keaktifan</h3>
                                <p className="text-xs text-[var(--text-secondary)] mt-0.5">{showStatusModal.name} (@{showStatusModal.username || '-'})</p>
                            </div>
                            <button
                                onClick={() => setShowStatusModal(null)}
                                className="text-[var(--text-secondary)] hover:text-[var(--text)]"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
                                </svg>
                            </button>
                        </div>

                        <form onSubmit={handleStatusSubmit} className="p-5 space-y-4">
                            <div className="space-y-2">
                                {STATUS_OPTIONS.map((opt) => (
                                    <label
                                        key={opt.value}
                                        className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition ${
                                            statusForm.data.status === opt.value
                                                ? 'bg-[var(--btn-primary)]/5 border-[var(--btn-primary)] shadow-xs'
                                                : 'bg-[var(--surface-alt)]/30 border-[var(--border)] hover:bg-[var(--surface-alt)]/60'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="status"
                                            value={opt.value}
                                            checked={statusForm.data.status === opt.value}
                                            onChange={(e) => statusForm.setData('status', e.target.value)}
                                            className="mt-1 text-[var(--btn-primary)] focus:ring-primary"
                                        />
                                        <div>
                                            <div className="text-xs font-bold text-[var(--text)]">{opt.label}</div>
                                            <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">{opt.desc}</div>
                                        </div>
                                    </label>
                                ))}
                            </div>

                            {statusForm.data.status === 'pasif' && (
                                <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800">
                                    <strong>Penting:</strong> Akun pengurus yang berstatus <strong>Pasif</strong> akan langsung dinonaktifkan dan diblokir dari login ke dashboard sistem sampai diaktifkan kembali oleh Admin, Divisi Inti, atau Ketua.
                                </div>
                            )}

                            <div className="flex justify-end gap-2 pt-2 border-t border-[var(--border)]">
                                <button
                                    type="button"
                                    onClick={() => setShowStatusModal(null)}
                                    className="px-4 py-2 text-sm font-semibold text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] rounded-xl transition"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={statusForm.processing}
                                    className="px-4 py-2 text-sm font-semibold text-[var(--btn-primary-text)] bg-[var(--btn-primary)] hover:bg-[var(--btn-primary)]/90 rounded-xl transition shadow-sm disabled:opacity-50"
                                >
                                    {statusForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Delete / Permanent Delete Confirmation Modal */}
            {deleteModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-[var(--surface)] rounded-2xl w-full max-w-sm border border-[var(--border)] shadow-xl p-5 text-center">
                        <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-3">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h3 className="font-serif font-bold text-base text-[var(--text)] mb-1">
                            {deleteModal.isPermanent ? 'Hapus Pengurus Permanen?' : 'Pindahkan ke Baru Dihapus?'}
                        </h3>
                        <p className="text-xs text-[var(--text-secondary)] mb-5">
                            {deleteModal.isPermanent
                                ? `Data pengurus "${deleteModal.item.name}" beserta akunnya akan dihapus permanen dari sistem dan tidak dapat dipulihkan.`
                                : `Data pengurus "${deleteModal.item.name}" akan dinonaktifkan dan masuk ke Baru Dihapus.`}
                        </p>
                        <div className="flex gap-2">
                            <button
                                type="button"
                                onClick={() => setDeleteModal(null)}
                                className="flex-1 px-4 py-2 text-xs font-semibold text-[var(--text-secondary)] bg-[var(--surface-alt)] hover:bg-[var(--surface)]-variant/30 rounded-xl transition"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleDelete}
                                className="flex-1 px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl transition shadow-sm"
                            >
                                {deleteModal.isPermanent ? 'Hapus Permanen' : 'Pindahkan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}

