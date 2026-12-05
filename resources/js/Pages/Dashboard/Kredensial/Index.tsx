import { useState, useMemo } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import PasswordInput from '@/Components/PasswordInput';

interface User {
    id: number;
    name: string;
    username: string;
}

interface PendaftarItem {
    id: number;
    nama_lengkap: string;
    no_hp: string;
    email: string | null;
    kelas: string;
    jurusan: string | null;
    alasan_gabung?: string | null;
    username_otomatis: string | null;
    password_otomatis: string | null;
    status: string | { value: string };
    user_id: number | null;
    created_at: string;
    user?: User | null;
}

interface AccountItem {
    id: number;
    user_id?: number | null;
    tipe: 'anggota' | 'pengurus' | 'pendaftaran';
    tipe_label: string;
    nama_lengkap: string;
    username: string;
    initial_password: string;
    email: string;
    no_hp: string;
    divisi: string;
    jabatan: string;
    kelas: string;
    jurusan: string;
    status: string;
    created_at: string;
    pendaftaran_item?: PendaftarItem | null;
}

interface Props {
    accountsList?: AccountItem[];
    pendaftarList?: PendaftarItem[];
    stats: {
        total_akun: number;
        total_anggota: number;
        total_pengurus: number;
        total_mentor?: number;
        total_pendaftar: number;
        menunggu_konfirmasi: number;
        diterima: number;
        ditolak: number;
    };
    filters?: {
        scope?: string;
        divisi?: string;
        search?: string;
        sort?: string;
    };
    showTrash?: boolean;
    trashCount?: number;
}

const DIVISI_OPTIONS = ['Media', 'Acara', 'Pendidikan', 'Humas', 'Inti'] as const;

export default function KredensialIndex({
    accountsList = [],
    pendaftarList = [],
    stats,
    filters = {},
    showTrash = false,
    trashCount = 0,
}: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [scopeFilter, setScopeFilter] = useState<'semua' | 'anggota' | 'pengurus' | 'mentor' | 'pendaftaran'>('semua');
    const [divisiFilter, setDivisiFilter] = useState<string>('semua');
    const [sortBy, setSortBy] = useState<string>(filters.sort || 'latest');
    const [currentPage, setCurrentPage] = useState<number>(1);
    const pageSize = 10;
    const [visiblePasswords, setVisiblePasswords] = useState<Record<string, boolean>>({});
    const [copiedId, setCopiedId] = useState<string | null>(null);

    const [showExportModal, setShowExportModal] = useState(false);
    const [exportScope, setExportScope] = useState<'semua' | 'anggota' | 'pengurus' | 'pendaftaran'>('semua');
    const [exportDivisi, setExportDivisi] = useState<string>('semua');

    const [confirmModal, setConfirmModal] = useState<{ item: PendaftarItem; aksi: 'terima' | 'tolak' } | null>(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingItem, setEditingItem] = useState<PendaftarItem | null>(null);

    const konfirmasiForm = useForm({
        aksi: 'terima',
        catatan: '',
    });

    const createForm = useForm({
        tipe: 'anggota' as 'anggota' | 'mentor',
        nama_lengkap: '',
        no_hp: '',
        kelas: 'X-1',
        jurusan: 'Rekayasa Perangkat Lunak',
        email: '',
        alasan_gabung: 'Pendaftaran akun baru FKTP',
    });

    const editForm = useForm({
        nama_lengkap: '',
        no_hp: '',
        kelas: '',
        jurusan: '',
        email: '',
        password_otomatis: '',
    });

    const togglePassword = (key: string) => {
        setVisiblePasswords((prev) => ({
            ...prev,
            [key]: !prev[key],
        }));
    };

    const copyToClipboard = (text: string, identifier: string) => {
        navigator.clipboard.writeText(text);
        setCopiedId(identifier);
        setTimeout(() => setCopiedId(null), 2000);
    };

    const handleConfirmSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!confirmModal) return;

        konfirmasiForm.post(route('dashboard.kredensial.konfirmasi', confirmModal.item.id), {
            onSuccess: () => {
                setConfirmModal(null);
                konfirmasiForm.reset();
            },
        });
    };

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post(route('dashboard.kredensial.store'), {
            onSuccess: () => {
                setShowCreateModal(false);
                createForm.reset();
            },
        });
    };

    const handleOpenEdit = (item: PendaftarItem) => {
        setEditingItem(item);
        editForm.setData({
            nama_lengkap: item.nama_lengkap,
            no_hp: item.no_hp,
            kelas: item.kelas,
            jurusan: item.jurusan || '',
            email: item.email || '',
            password_otomatis: item.password_otomatis || '',
        });
        setShowEditModal(true);
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem) return;

        editForm.post(route('dashboard.kredensial.update', editingItem.id), {
            onSuccess: () => {
                setShowEditModal(false);
                setEditingItem(null);
            },
        });
    };

    const handleDelete = (item: PendaftarItem) => {
        if (confirm(`Pindahkan pendaftar "${item.nama_lengkap}" ke Baru Dihapus?`)) {
            router.delete(route('dashboard.kredensial.destroy', item.id));
        }
    };

    const handleDeleteUser = (account: AccountItem) => {
        const userId = account.user_id || account.id;
        if (confirm(`Pindahkan akun "${account.nama_lengkap}" (@${account.username}) ke Baru Dihapus? Akun ini akan dinonaktifkan dan terhapus dari direktori anggota.`)) {
            router.delete(route('dashboard.kredensial.destroy-user', userId));
        }
    };

    const handleRestore = (id: number) => {
        if (confirm('Pulihkan data calon anggota ini dari tong sampah?')) {
            router.post(route('dashboard.kredensial.restore', id));
        }
    };

    const handleForceDelete = (id: number) => {
        if (confirm('Hapus permanen data ini? Data tidak dapat dikembalikan!')) {
            router.delete(route('dashboard.kredensial.force-delete', id));
        }
    };

    // Client-side filtering across the returned account list
    const filteredAccounts = accountsList.filter((acc) => {
        // Scope filter
        if (scopeFilter !== 'semua' && acc.tipe !== scopeFilter) {
            return false;
        }

        // Divisi filter for pengurus
        if (scopeFilter === 'pengurus' && divisiFilter !== 'semua' && acc.divisi !== divisiFilter) {
            return false;
        }

        // Search
        if (search) {
            const q = search.toLowerCase();
            const matchName = acc.nama_lengkap.toLowerCase().includes(q);
            const matchUser = acc.username.toLowerCase().includes(q);
            const matchEmail = acc.email.toLowerCase().includes(q);
            const matchPhone = acc.no_hp.toLowerCase().includes(q);
            const matchClass = acc.kelas.toLowerCase().includes(q);
            const matchDiv = acc.divisi.toLowerCase().includes(q);
            return matchName || matchUser || matchEmail || matchPhone || matchClass || matchDiv;
        }

        return true;
    });

    const sortedAccounts = useMemo(() => {
        const list = [...filteredAccounts];
        switch (sortBy) {
            case 'name_asc':
                return list.sort((a, b) => a.nama_lengkap.localeCompare(b.nama_lengkap, 'id'));
            case 'name_desc':
                return list.sort((a, b) => b.nama_lengkap.localeCompare(a.nama_lengkap, 'id'));
            case 'username':
                return list.sort((a, b) => (a.username || '').localeCompare(b.username || '', 'id'));
            case 'tipe':
                return list.sort((a, b) => a.tipe.localeCompare(b.tipe, 'id'));
            case 'status':
                return list.sort((a, b) => (a.status || '').localeCompare(b.status || '', 'id'));
            case 'oldest':
                return list.sort((a, b) => (a.id || 0) - (b.id || 0));
            case 'latest':
            default:
                return list.sort((a, b) => (b.id || 0) - (a.id || 0));
        }
    }, [filteredAccounts, sortBy]);

    const totalPages = Math.ceil(sortedAccounts.length / pageSize) || 1;
    const currentAccounts = useMemo(() => {
        const start = (currentPage - 1) * pageSize;
        return sortedAccounts.slice(start, start + pageSize);
    }, [sortedAccounts, currentPage, pageSize]);

    const getExcelDownloadUrl = () => {
        const params = new URLSearchParams();
        if (exportScope !== 'semua') params.set('scope', exportScope);
        if (exportScope === 'pengurus' && exportDivisi !== 'semua') params.set('divisi', exportDivisi);
        if (sortBy) params.set('sort', sortBy);
        return `${route('dashboard.kredensial.export-excel')}?${params.toString()}`;
    };

    const getPdfDownloadUrl = () => {
        const params = new URLSearchParams();
        if (exportScope !== 'semua') params.set('scope', exportScope);
        if (exportScope === 'pengurus' && exportDivisi !== 'semua') params.set('divisi', exportDivisi);
        if (sortBy) params.set('sort', sortBy);
        return `${route('dashboard.kredensial.export-pdf')}?${params.toString()}`;
    };

    return (
        <DashboardLayout title="Akun">
            <Head title="Akun - Dashboard FKTP" />

            <div className="flex flex-col gap-6">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-2">
                            <span className="material-symbols-outlined text-[15px]">badge</span>
                            <span>Manajemen Kredensial Pengguna</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
                            {showTrash ? 'Baru Dihapus: Akun Anggota' : 'Akun'}
                        </h1>
                        <p className="text-sm sm:text-base text-slate-500 mt-1">
                            {showTrash
                                ? 'Daftar calon anggota yang berada di Baru Dihapus.'
                                : 'Kelola username & password awal untuk anggota baru dan pengurus FKTP, serta ekspor data ke Excel atau PDF.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                        {/* Toggle Trash Button */}
                        <Link
                            href={route('dashboard.kredensial', showTrash ? {} : { trash: 1 })}
                            className={`inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl text-xs sm:text-sm font-semibold border transition-all ${
                                showTrash
                                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {showTrash ? 'inventory_2' : 'delete'}
                            </span>
                            <span>{showTrash ? 'Data Aktif' : `Baru Dihapus (${trashCount})`}</span>
                        </Link>

                        {!showTrash && (
                            <>
                                {/* Open Export Modal Button */}
                                <button
                                    type="button"
                                    onClick={() => setShowExportModal(true)}
                                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs sm:text-sm transition-all border border-emerald-200"
                                >
                                    <span className="material-symbols-outlined text-[18px]">file_download</span>
                                    <span>Ekspor & Cetak</span>
                                    <span>Ekspor Data</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(true)}
                                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-[#0054d6] hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm shadow-md shadow-blue-500/20 transition-all active:scale-95"
                                >
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                    </svg>
                                    <span>Tambah Akun Baru</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Stats Summary Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
                    <div className="bg-white rounded-3xl p-4.5 border border-slate-100 shadow-sm flex flex-col justify-between">
                        <div className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider">Total Akun</div>
                        <div className="flex items-baseline justify-between mt-2">
                            <span className="text-2xl sm:text-3xl font-extrabold text-[#0054d6]">{stats.total_akun}</span>
                            <span className="text-xs font-medium text-slate-400">Pengguna</span>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-4.5 border border-slate-100 shadow-sm flex flex-col justify-between">
                        <div className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider">Akun Anggota</div>
                        <div className="flex items-baseline justify-between mt-2">
                            <span className="text-2xl sm:text-3xl font-extrabold text-blue-600">{stats.total_anggota}</span>
                            <span className="text-xs font-medium text-blue-500">Anggota</span>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-4.5 border border-slate-100 shadow-sm flex flex-col justify-between">
                        <div className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider">Akun Pengurus</div>
                        <div className="flex items-baseline justify-between mt-2">
                            <span className="text-2xl sm:text-3xl font-extrabold text-amber-600">{stats.total_pengurus}</span>
                            <span className="text-xs font-medium text-amber-500">Pengurus</span>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-4.5 border border-slate-100 shadow-sm flex flex-col justify-between">
                        <div className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider">Akun Mentor</div>
                        <div className="flex items-baseline justify-between mt-2">
                            <span className="text-2xl sm:text-3xl font-extrabold text-purple-600">{stats.total_mentor || 0}</span>
                            <span className="text-xs font-medium text-purple-500">Mentor</span>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-4.5 border border-slate-100 shadow-sm flex flex-col justify-between">
                        <div className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider">Pendaftar Baru</div>
                        <div className="flex items-baseline justify-between mt-2">
                            <span className="text-2xl sm:text-3xl font-extrabold text-indigo-600">{stats.menunggu_konfirmasi}</span>
                            <span className="text-xs font-medium text-indigo-500">Menunggu</span>
                        </div>
                    </div>
                </div>

                {/* Filters & Scope Tabs */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white rounded-3xl p-4 border border-slate-100 shadow-sm">
                    {/* Scope Tabs */}
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
                        <button
                            type="button"
                            onClick={() => {
                                setScopeFilter('semua');
                                setCurrentPage(1);
                            }}
                            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                                scopeFilter === 'semua'
                                    ? 'bg-[#0054d6] text-white shadow-md'
                                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            Semua Akun ({accountsList.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setScopeFilter('anggota');
                                setCurrentPage(1);
                            }}
                            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                                scopeFilter === 'anggota'
                                    ? 'bg-[#0054d6] text-white shadow-md'
                                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            Akun Anggota Saja ({stats.total_anggota})
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setScopeFilter('pengurus');
                                setCurrentPage(1);
                            }}
                            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                                scopeFilter === 'pengurus'
                                    ? 'bg-[#0054d6] text-white shadow-md'
                                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            Akun Pengurus ({stats.total_pengurus})
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setScopeFilter('mentor');
                                setCurrentPage(1);
                            }}
                            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                                scopeFilter === 'mentor'
                                    ? 'bg-[#0054d6] text-white shadow-md'
                                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            Akun Mentor ({stats.total_mentor || 0})
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setScopeFilter('pendaftaran');
                                setCurrentPage(1);
                            }}
                            className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
                                scopeFilter === 'pendaftaran'
                                    ? 'bg-[#0054d6] text-white shadow-md'
                                    : 'bg-slate-50 text-slate-600 hover:bg-slate-100'
                            }`}
                        >
                            Pendaftar Baru ({stats.menunggu_konfirmasi})
                        </button>
                    </div>

                    {/* Sort & Search Controls */}
                    <div className="flex flex-col sm:flex-row items-center gap-2 w-full md:w-auto">
                        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-2xl px-3 py-2 text-xs sm:text-sm shrink-0 w-full sm:w-auto">
                            <span className="material-symbols-outlined text-slate-400 text-[18px]">sort</span>
                            <select
                                value={sortBy}
                                onChange={(e) => {
                                    setSortBy(e.target.value);
                                    setCurrentPage(1);
                                }}
                                aria-label="Urutkan Akun"
                                className="bg-transparent text-slate-800 font-semibold focus:outline-none cursor-pointer w-full sm:w-auto"
                            >
                                <option value="latest">Terbaru</option>
                                <option value="oldest">Terlama</option>
                                <option value="name_asc">Nama (A - Z)</option>
                                <option value="name_desc">Nama (Z - A)</option>
                                <option value="username">Username</option>
                                <option value="tipe">Tipe Akun</option>
                                <option value="status">Status</option>
                            </select>
                        </div>

                        <div className="relative w-full sm:w-64">
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => {
                                    setSearch(e.target.value);
                                    setCurrentPage(1);
                                }}
                                placeholder="Cari nama, username, email..."
                                className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-2xl text-xs sm:text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0054d6]/20 focus:border-[#0054d6] transition"
                            />
                            <span className="material-symbols-outlined text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 text-[18px]">
                                search
                            </span>
                        </div>
                    </div>
                </div>

                {/* Sub-Filter Divisi when Pengurus tab is selected */}
                {scopeFilter === 'pengurus' && (
                    <div className="flex items-center gap-2 bg-white rounded-2xl p-3 border border-slate-100 shadow-sm overflow-x-auto scrollbar-none">
                        <span className="text-xs font-semibold text-slate-500 px-2 shrink-0">Filter Divisi:</span>
                        <button
                            type="button"
                            onClick={() => {
                                setDivisiFilter('semua');
                                setCurrentPage(1);
                            }}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                                divisiFilter === 'semua' ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                            Semua Divisi
                        </button>
                        {DIVISI_OPTIONS.map((div) => (
                            <button
                                key={div}
                                type="button"
                                onClick={() => {
                                    setDivisiFilter(div);
                                    setCurrentPage(1);
                                }}
                                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                                    divisiFilter === div ? 'bg-amber-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                }`}
                            >
                                {div}
                            </button>
                        ))}
                    </div>
                )}

                {/* Accounts Table */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs sm:text-sm">
                            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 font-semibold">
                                <tr>
                                    <th
                                        className="py-4 px-5 cursor-pointer hover:text-slate-800 select-none"
                                        onClick={() => {
                                            setSortBy(sortBy === 'name_asc' ? 'name_desc' : 'name_asc');
                                            setCurrentPage(1);
                                        }}
                                        title="Urutkan berdasarkan nama"
                                    >
                                        <div className="flex items-center gap-1">
                                            <span>Pengguna & Akun</span>
                                            <span className="material-symbols-outlined text-[14px]">
                                                {sortBy === 'name_asc' ? 'arrow_upward' : sortBy === 'name_desc' ? 'arrow_downward' : 'unfold_more'}
                                            </span>
                                        </div>
                                    </th>
                                    <th
                                        className="py-4 px-5 cursor-pointer hover:text-slate-800 select-none"
                                        onClick={() => {
                                            setSortBy(sortBy === 'tipe' ? 'latest' : 'tipe');
                                            setCurrentPage(1);
                                        }}
                                        title="Urutkan berdasarkan tipe akun"
                                    >
                                        <div className="flex items-center gap-1">
                                            <span>Tipe & Divisi</span>
                                            <span className="material-symbols-outlined text-[14px]">
                                                {sortBy === 'tipe' ? 'arrow_downward' : 'unfold_more'}
                                            </span>
                                        </div>
                                    </th>
                                    <th className="py-4 px-5">Kelas / Jabatan</th>
                                    <th
                                        className="py-4 px-5 cursor-pointer hover:text-slate-800 select-none"
                                        onClick={() => {
                                            setSortBy(sortBy === 'username' ? 'latest' : 'username');
                                            setCurrentPage(1);
                                        }}
                                        title="Urutkan berdasarkan username"
                                    >
                                        <div className="flex items-center gap-1">
                                            <span>Username</span>
                                            <span className="material-symbols-outlined text-[14px]">
                                                {sortBy === 'username' ? 'arrow_downward' : 'unfold_more'}
                                            </span>
                                        </div>
                                    </th>
                                    <th className="py-4 px-5">Password Awal</th>
                                    <th
                                        className="py-4 px-5 cursor-pointer hover:text-slate-800 select-none"
                                        onClick={() => {
                                            setSortBy(sortBy === 'status' ? 'latest' : 'status');
                                            setCurrentPage(1);
                                        }}
                                        title="Urutkan berdasarkan status"
                                    >
                                        <div className="flex items-center gap-1">
                                            <span>Status</span>
                                            <span className="material-symbols-outlined text-[14px]">
                                                {sortBy === 'status' ? 'arrow_downward' : 'unfold_more'}
                                            </span>
                                        </div>
                                    </th>
                                    <th className="py-4 px-5 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-slate-700">
                                {currentAccounts.length > 0 ? (
                                    currentAccounts.map((item, idx) => {
                                        const passKey = `${item.tipe}-${item.id}`;
                                        const isPassVisible = Boolean(visiblePasswords[passKey]);

                                        return (
                                            <tr key={passKey} className="hover:bg-slate-50/60 transition-colors">
                                                <td className="py-4 px-5">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-9 h-9 rounded-full bg-blue-100 text-[#0054d6] font-bold flex items-center justify-center shrink-0 uppercase text-xs">
                                                            {item.nama_lengkap.substring(0, 2)}
                                                        </div>
                                                        <div>
                                                            <div className="font-bold text-slate-800">{item.nama_lengkap}</div>
                                                            <div className="text-[11px] text-slate-400">{item.email}</div>
                                                            {item.no_hp && (
                                                                <div className="text-[11px] text-emerald-600">{item.no_hp}</div>
                                                            )}
                                                        </div>
                                                    </div>
                                                </td>
                                                <td className="py-4 px-5">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                                                        item.tipe === 'pengurus'
                                                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                                                            : item.tipe === 'anggota'
                                                            ? 'bg-blue-50 text-blue-800 border-blue-200'
                                                            : 'bg-indigo-50 text-indigo-800 border-indigo-200'
                                                    }`}>
                                                        {item.tipe_label}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-5">
                                                    <div className="font-semibold text-slate-800">{item.jabatan}</div>
                                                    <div className="text-[11px] text-slate-400">{item.kelas} {item.jurusan ? `• ${item.jurusan}` : ''}</div>
                                                </td>
                                                <td className="py-4 px-5">
                                                    {item.user_id || (item.tipe !== 'pendaftaran' && item.username !== 'Belum Ada Akun') ? (
                                                        <div className="flex items-center gap-1.5">
                                                            <code className="bg-slate-100 text-slate-800 px-2 py-1 rounded-md font-mono text-xs font-semibold">
                                                                {item.username}
                                                            </code>
                                                            <button
                                                                type="button"
                                                                onClick={() => copyToClipboard(item.username, `user-${passKey}`)}
                                                                className="text-slate-400 hover:text-slate-700 p-1 rounded"
                                                                title="Salin Username"
                                                            >
                                                                <span className="material-symbols-outlined text-[16px]">
                                                                    {copiedId === `user-${passKey}` ? 'check' : 'content_copy'}
                                                                </span>
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 text-slate-500 italic">
                                                            <span className="material-symbols-outlined text-[14px]">lock_clock</span>
                                                            Belum ada akun
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-4 px-5">
                                                    {item.user_id || (item.tipe !== 'pendaftaran' && item.initial_password !== 'Menunggu Persetujuan') ? (
                                                        <div className="flex items-center gap-1.5">
                                                            <code className="bg-slate-100 text-slate-800 px-2 py-1 rounded-md font-mono text-xs font-semibold">
                                                                {isPassVisible ? item.initial_password : '••••••••'}
                                                            </code>
                                                            <button
                                                                type="button"
                                                                onClick={() => togglePassword(passKey)}
                                                                className="text-slate-400 hover:text-slate-700 p-1 rounded"
                                                                title={isPassVisible ? 'Sembunyikan' : 'Tampilkan'}
                                                            >
                                                                <span className="material-symbols-outlined text-[16px]">
                                                                    {isPassVisible ? 'visibility_off' : 'visibility'}
                                                                </span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => copyToClipboard(item.initial_password, `pass-${passKey}`)}
                                                                className="text-slate-400 hover:text-slate-700 p-1 rounded"
                                                                title="Salin Password"
                                                            >
                                                                <span className="material-symbols-outlined text-[16px]">
                                                                    {copiedId === `pass-${passKey}` ? 'check' : 'content_copy'}
                                                                </span>
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200/50">
                                                            <span className="material-symbols-outlined text-[14px]">hourglass_empty</span>
                                                            Menunggu Persetujuan
                                                        </span>
                                                    )}
                                                </td>
                                                <td className="py-4 px-5">
                                                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                                        item.status.toLowerCase().includes('aktif')
                                                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                                            : item.status.toLowerCase().includes('tolak')
                                                            ? 'bg-red-50 text-red-700 border border-red-200'
                                                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                                                    }`}>
                                                        {item.status}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-5 text-right whitespace-nowrap">
                                                    {showTrash ? (
                                                        <div className="flex items-center justify-end gap-1.5">
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRestore(item.id)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl border border-emerald-200 transition"
                                                                title="Pulihkan calon anggota ini"
                                                            >
                                                                <span className="material-symbols-outlined text-[15px]">restore_from_trash</span>
                                                                <span>Pulihkan</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleForceDelete(item.id)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-xl border border-red-200 transition"
                                                                title="Hapus permanen"
                                                            >
                                                                <span className="material-symbols-outlined text-[15px]">delete_forever</span>
                                                                <span>Hapus</span>
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <>
                                                            {item.tipe === 'pendaftaran' && item.pendaftaran_item && (
                                                                <div className="flex items-center justify-end gap-1.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => setConfirmModal({ item: item.pendaftaran_item!, aksi: 'terima' })}
                                                                        className="px-2.5 py-1 text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition"
                                                                        title="Konfirmasi Pendaftaran"
                                                                    >
                                                                        Terima
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleOpenEdit(item.pendaftaran_item!)}
                                                                        className="p-1 text-slate-400 hover:text-[#0054d6] rounded"
                                                                        title="Edit Pendaftar"
                                                                    >
                                                                        <span className="material-symbols-outlined text-[18px]">edit</span>
                                                                    </button>
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => handleDelete(item.pendaftaran_item!)}
                                                                        className="p-1 text-slate-400 hover:text-red-600 rounded"
                                                                        title="Hapus ke Baru Dihapus"
                                                                    >
                                                                        <span className="material-symbols-outlined text-[18px]">delete</span>
                                                                    </button>
                                                                </div>
                                                            )}

                                                            {item.tipe !== 'pendaftaran' && (
                                                                <div className="flex items-center justify-end gap-1.5">
                                                                    <button
                                                                        type="button"
                                                                        onClick={() => copyToClipboard(`Username: ${item.username}\nPassword: ${item.initial_password}\nWebsite: ${window.location.origin}/login`, `all-${passKey}`)}
                                                                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition"
                                                                        title="Salin username & password lengkap untuk dibagikan"
                                                                    >
                                                                        <span className="material-symbols-outlined text-[14px]">share</span>
                                                                        <span>{copiedId === `all-${passKey}` ? 'Tersalin!' : 'Bagikan'}</span>
                                                                    </button>
                                                                    {(item.tipe === 'anggota' || item.tipe === 'pengurus' || item.tipe === 'mentor') && (
                                                                        <button
                                                                            type="button"
                                                                            onClick={() => handleDeleteUser(item)}
                                                                            className="p-1 text-slate-400 hover:text-red-600 rounded transition"
                                                                            title={`Pindahkan akun ${item.nama_lengkap} ke Baru Dihapus`}
                                                                        >
                                                                            <span className="material-symbols-outlined text-[18px]">delete</span>
                                                                        </button>
                                                                    )}
                                                                </div>
                                                            )}
                                                        </>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan={7} className="py-12 text-center text-slate-400">
                                            <div className="flex flex-col items-center justify-center">
                                                <span className="material-symbols-outlined text-4xl text-slate-300 mb-2">
                                                    person_off
                                                </span>
                                                <p className="font-semibold text-sm">Tidak ada data akun yang sesuai filter.</p>
                                                <p className="text-xs text-slate-400 mt-0.5">
                                                    Coba ganti filter tab atau kata kunci pencarian.
                                                </p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    {sortedAccounts.length > pageSize && (
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-6 py-4 border-t border-slate-100 bg-slate-50/50">
                            <div className="text-xs text-slate-500 font-medium">
                                Menampilkan <span className="font-semibold text-slate-700">{(currentPage - 1) * pageSize + 1}</span> - <span className="font-semibold text-slate-700">{Math.min(currentPage * pageSize, sortedAccounts.length)}</span> dari <span className="font-semibold text-slate-700">{sortedAccounts.length}</span> akun
                            </div>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                                        currentPage === 1
                                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                            : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                                    }`}
                                >
                                    Sebelumnya
                                </button>
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                                    <button
                                        key={pageNum}
                                        type="button"
                                        onClick={() => setCurrentPage(pageNum)}
                                        className={`w-8 h-8 rounded-xl text-xs font-semibold transition-all ${
                                            currentPage === pageNum
                                                ? 'bg-[#0054d6] text-white shadow-md'
                                                : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200'
                                        }`}
                                    >
                                        {pageNum}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                                        currentPage === totalPages
                                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                                            : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                                    }`}
                                >
                                    Berikutnya
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>

            {/* Export Selection Modal */}
            {showExportModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-3xl w-full max-w-md border border-slate-100 shadow-2xl p-6">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                            <div>
                                <h3 className="font-bold text-lg text-slate-800">Ekspor & Cetak Akun</h3>
                                <p className="text-xs text-slate-500">Pilih lingkup akun yang ingin diekspor</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowExportModal(false)}
                                className="text-slate-400 hover:text-slate-600"
                            >
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-2">Pilih Lingkup Akun:</label>
                                <div className="space-y-2">
                                    <label className="flex items-center gap-2.5 p-3 rounded-2xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition">
                                        <input
                                            type="radio"
                                            name="exportScope"
                                            value="semua"
                                            checked={exportScope === 'semua'}
                                            onChange={() => setExportScope('semua')}
                                            className="text-[#0054d6] focus:ring-[#0054d6]"
                                        />
                                        <div>
                                            <div className="text-xs font-bold text-slate-800">Semua Akun Pengguna</div>
                                            <div className="text-[11px] text-slate-500">Akun Anggota + Seluruh Pengurus Organisasi</div>
                                        </div>
                                    </label>

                                    <label className="flex items-center gap-2.5 p-3 rounded-2xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition">
                                        <input
                                            type="radio"
                                            name="exportScope"
                                            value="anggota"
                                            checked={exportScope === 'anggota'}
                                            onChange={() => setExportScope('anggota')}
                                            className="text-[#0054d6] focus:ring-[#0054d6]"
                                        />
                                        <div>
                                            <div className="text-xs font-bold text-slate-800">Akun Anggota Saja</div>
                                            <div className="text-[11px] text-slate-500">Hanya data akun member/anggota aktif</div>
                                        </div>
                                    </label>

                                    <label className="flex items-center gap-2.5 p-3 rounded-2xl border border-slate-200 hover:bg-slate-50 cursor-pointer transition">
                                        <input
                                            type="radio"
                                            name="exportScope"
                                            value="pengurus"
                                            checked={exportScope === 'pengurus'}
                                            onChange={() => setExportScope('pengurus')}
                                            className="text-[#0054d6] focus:ring-[#0054d6]"
                                        />
                                        <div>
                                            <div className="text-xs font-bold text-slate-800">Akun Pengurus Tertentu</div>
                                            <div className="text-[11px] text-slate-500">Bisa memilih semua divisi atau divisi tertentu</div>
                                        </div>
                                    </label>
                                </div>
                            </div>

                            {exportScope === 'pengurus' && (
                                <div className="p-3.5 bg-amber-50 rounded-2xl border border-amber-200 space-y-2">
                                    <label className="block text-xs font-semibold text-amber-900">Pilih Divisi Pengurus:</label>
                                    <select
                                        value={exportDivisi}
                                        onChange={(e) => setExportDivisi(e.target.value)}
                                        className="w-full text-xs bg-white border border-amber-300 rounded-xl px-3 py-2 text-slate-800 outline-none"
                                    >
                                        <option value="semua">Semua Divisi Pengurus</option>
                                        {DIVISI_OPTIONS.map((div) => (
                                            <option key={div} value={div}>Divisi {div}</option>
                                        ))}
                                    </select>
                                </div>
                            )}

                            <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row gap-2.5">
                                <a
                                    href={getExcelDownloadUrl()}
                                    className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs sm:text-sm shadow-md transition"
                                    onClick={() => setShowExportModal(false)}
                                >
                                    <span className="material-symbols-outlined text-[18px]">table_view</span>
                                    <span>Unduh Excel (.csv)</span>
                                </a>

                                <a
                                    href={getPdfDownloadUrl()}
                                    className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-2xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs sm:text-sm shadow-md transition"
                                    onClick={() => setShowExportModal(false)}
                                >
                                    <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
                                    <span>Unduh PDF (.pdf)</span>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Confirm Registration Modal */}
            {confirmModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-3xl w-full max-w-md border border-slate-100 shadow-2xl p-6">
                        <h3 className="text-lg font-bold text-slate-800 mb-2">
                            {confirmModal.aksi === 'terima' ? 'Terima Calon Anggota' : 'Tolak Pendaftaran'}
                        </h3>
                        <p className="text-xs text-slate-500 mb-4">
                            {confirmModal.aksi === 'terima'
                                ? `Konfirmasi bahwa calon anggota "${confirmModal.item.nama_lengkap}" resmi diterima sebagai Anggota Aktif FKTP. Akun login akan otomatis dibuatkan dan langsung aktif.`
                                : `Pendaftaran calon anggota "${confirmModal.item.nama_lengkap}" akan ditolak.`}
                        </p>

                        <form onSubmit={handleConfirmSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan Tambahan (Opsional)</label>
                                <textarea
                                    value={konfirmasiForm.data.catatan}
                                    onChange={(e) => konfirmasiForm.setData('catatan', e.target.value)}
                                    placeholder="Contoh: Selamat bergabung di FKTP!"
                                    className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6]"
                                    rows={3}
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setConfirmModal(null)}
                                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={konfirmasiForm.processing}
                                    className={`px-4 py-2 text-xs font-semibold text-white rounded-xl shadow-md ${
                                        confirmModal.aksi === 'terima' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-red-600 hover:bg-red-700'
                                    }`}
                                >
                                    {konfirmasiForm.processing ? 'Memproses...' : confirmModal.aksi === 'terima' ? 'Terima & Aktifkan' : 'Tolak'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Create Manual Registration Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-3xl w-full max-w-lg border border-slate-100 shadow-2xl p-6">
                        <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
                            <h3 className="font-bold text-lg text-slate-800">
                                {createForm.data.tipe === 'mentor' ? 'Buat Akun Mentor Baru' : 'Tambah Calon Anggota Baru'}
                            </h3>
                            <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        {/* Tipe Selector Toggle */}
                        <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl mb-4">
                            <button
                                type="button"
                                onClick={() => createForm.setData('tipe', 'anggota')}
                                className={`py-2 text-xs font-bold rounded-xl transition ${
                                    createForm.data.tipe === 'anggota'
                                        ? 'bg-white text-blue-700 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Calon Anggota
                            </button>
                            <button
                                type="button"
                                onClick={() => createForm.setData('tipe', 'mentor')}
                                className={`py-2 text-xs font-bold rounded-xl transition ${
                                    createForm.data.tipe === 'mentor'
                                        ? 'bg-white text-purple-700 shadow-sm'
                                        : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                Akun Mentor
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
                                <input
                                    type="text"
                                    required
                                    value={createForm.data.nama_lengkap}
                                    onChange={(e) => createForm.setData('nama_lengkap', e.target.value)}
                                    placeholder={createForm.data.tipe === 'mentor' ? 'Contoh: Ahmad Fauzi, S.Kom' : 'Contoh: Budi Santoso'}
                                    className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6]"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">No. WhatsApp *</label>
                                    <input
                                        type="text"
                                        required
                                        value={createForm.data.no_hp}
                                        onChange={(e) => createForm.setData('no_hp', e.target.value)}
                                        placeholder="081234567890"
                                        className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Email {createForm.data.tipe === 'mentor' ? '(Opsional - Auto Gen)' : '(Opsional)'}
                                    </label>
                                    <input
                                        type="email"
                                        value={createForm.data.email}
                                        onChange={(e) => createForm.setData('email', e.target.value)}
                                        placeholder={createForm.data.tipe === 'mentor' ? 'mentor@fktp.sch.id' : 'budi@gmail.com'}
                                        className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6]"
                                    />
                                </div>
                            </div>

                            {createForm.data.tipe === 'anggota' && (
                                <div className="grid grid-cols-2 gap-3">
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas *</label>
                                        <input
                                            type="text"
                                            required
                                            value={createForm.data.kelas}
                                            onChange={(e) => createForm.setData('kelas', e.target.value)}
                                            placeholder="X-1"
                                            className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6]"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-xs font-semibold text-slate-700 mb-1">Jurusan</label>
                                        <input
                                            type="text"
                                            value={createForm.data.jurusan}
                                            onChange={(e) => createForm.setData('jurusan', e.target.value)}
                                            placeholder="Rekayasa Perangkat Lunak"
                                            className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6]"
                                        />
                                    </div>
                                </div>
                            )}

                            {createForm.data.tipe === 'mentor' ? (
                                <p className="text-[11px] text-purple-700 bg-purple-50 p-3 rounded-2xl border border-purple-100">
                                    ℹ Akun Mentor akan langsung dibuat aktif. Username dan Password acak aman akan otomatis digenerate dan kredensial dapat langsung disalin/diekspor untuk dibagikan kepada mentor.
                                </p>
                            ) : (
                                <p className="text-[11px] text-blue-600 bg-blue-50 p-3 rounded-2xl border border-blue-100">
                                    ℹ Calon anggota didaftarkan sebagai pendaftar baru (belum memiliki akun login). Akun login dan status Anggota Aktif akan otomatis dibuatkan saat pendaftaran disetujui / diterima.
                                </p>
                            )}

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={createForm.processing}
                                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0054d6] hover:bg-blue-700 rounded-xl shadow-md disabled:opacity-50"
                                >
                                    {createForm.processing ? 'Menyimpan...' : (createForm.data.tipe === 'mentor' ? 'Buat Akun Mentor' : 'Simpan Calon Anggota')}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Edit Pendaftar Modal */}
            {showEditModal && editingItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white rounded-3xl w-full max-w-lg border border-slate-100 shadow-2xl p-6">
                        <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-4">
                            <h3 className="font-bold text-lg text-slate-800">Edit Data Calon Anggota</h3>
                            <button onClick={() => setShowEditModal(false)} className="text-slate-400 hover:text-slate-600">
                                <span className="material-symbols-outlined">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleEditSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
                                <input
                                    type="text"
                                    required
                                    value={editForm.data.nama_lengkap}
                                    onChange={(e) => editForm.setData('nama_lengkap', e.target.value)}
                                    className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6]"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">No. WhatsApp *</label>
                                    <input
                                        type="text"
                                        required
                                        value={editForm.data.no_hp}
                                        onChange={(e) => editForm.setData('no_hp', e.target.value)}
                                        className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
                                    <input
                                        type="email"
                                        value={editForm.data.email}
                                        onChange={(e) => editForm.setData('email', e.target.value)}
                                        className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6]"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Kelas *</label>
                                    <input
                                        type="text"
                                        required
                                        value={editForm.data.kelas}
                                        onChange={(e) => editForm.setData('kelas', e.target.value)}
                                        className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6]"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Jurusan</label>
                                    <input
                                        type="text"
                                        value={editForm.data.jurusan}
                                        onChange={(e) => editForm.setData('jurusan', e.target.value)}
                                        className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6]"
                                    />
                                </div>
                            </div>

                            {editingItem.user_id || editingItem.password_otomatis ? (
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">Password Akun</label>
                                    <PasswordInput
                                        value={editForm.data.password_otomatis}
                                        onChange={(e) => editForm.setData('password_otomatis', e.target.value)}
                                        className="w-full text-xs p-3 bg-slate-50 border border-slate-200 rounded-2xl outline-none focus:border-[#0054d6] font-mono"
                                    />
                                </div>
                            ) : (
                                <div className="p-3 bg-amber-50 rounded-2xl border border-amber-200/50 text-amber-800 text-xs flex items-center gap-2">
                                    <span className="material-symbols-outlined text-[18px] text-amber-600">info</span>
                                    <span>Akun login belum dibuat. Username dan password otomatis digenerate saat pendaftar disetujui/diterima.</span>
                                </div>
                            )}

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowEditModal(false)}
                                    className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editForm.processing}
                                    className="px-4 py-2 text-xs font-semibold text-white bg-[#0054d6] hover:bg-blue-700 rounded-xl shadow-md disabled:opacity-50"
                                >
                                    {editForm.processing ? 'Menyimpan...' : 'Perbarui Data'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
