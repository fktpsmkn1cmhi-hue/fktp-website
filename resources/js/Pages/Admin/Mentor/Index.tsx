import { useState } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';
import PasswordInput from '@/Components/PasswordInput';

interface MentorItem {
    id: number;
    name: string;
    username: string;
    email: string;
    no_hp: string | null;
    avatar_url: string | null;
    kegiatan_binaan_count: number;
    created_at: string;
    deleted_at?: string | null;
}

interface PaginatedMentors {
    data: MentorItem[];
    total: number;
    current_page: number;
    last_page: number;
    links: { url: string | null; label: string; active: boolean }[];
}

interface Props {
    mentors: PaginatedMentors;
    stats: {
        total_mentor: number;
        aktif_bimbingan: number;
    };
    filters: {
        search?: string;
    };
    showTrash?: boolean;
    trashCount?: number;
}

export default function MentorIndex({
    mentors,
    stats,
    filters = {},
    showTrash = false,
    trashCount = 0,
}: Props) {
    const [search, setSearch] = useState(filters.search || '');
    const [isCreateOpen, setIsCreateOpen] = useState(false);
    const [isEditOpen, setIsEditOpen] = useState(false);
    const [editingMentor, setEditingMentor] = useState<MentorItem | null>(null);

    const createForm = useForm({
        name: '',
        username: '',
        email: '',
        password: '',
        no_hp: '',
    });

    const editForm = useForm({
        name: '',
        username: '',
        email: '',
        password: '',
        no_hp: '',
    });

    const handleSearch = (e: React.FormEvent) => {
        e.preventDefault();
        router.get(
            route('admin.mentor.index'),
            {
                search: search || undefined,
                trash: showTrash ? 1 : undefined,
            },
            { preserveState: true }
        );
    };

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post(route('admin.mentor.store'), {
            onSuccess: () => {
                setIsCreateOpen(false);
                createForm.reset();
            },
        });
    };

    const handleOpenEdit = (mentor: MentorItem) => {
        setEditingMentor(mentor);
        editForm.setData({
            name: mentor.name,
            username: mentor.username,
            email: mentor.email,
            no_hp: mentor.no_hp || '',
            password: '',
        });
        setIsEditOpen(true);
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingMentor) return;

        editForm.post(route('admin.mentor.update', editingMentor.id), {
            onSuccess: () => {
                setIsEditOpen(false);
                setEditingMentor(null);
            },
        });
    };

    const handleDelete = (mentor: MentorItem) => {
        if (confirm(`Pindahkan akun mentor "${mentor.name}" ke Tong Sampah?`)) {
            router.delete(route('admin.mentor.destroy', mentor.id));
        }
    };

    const handleRestore = (mentor: MentorItem) => {
        if (confirm(`Pulihkan akun mentor "${mentor.name}" dari tong sampah?`)) {
            router.post(route('admin.mentor.restore', mentor.id));
        }
    };

    const handleForceDelete = (mentor: MentorItem) => {
        if (
            confirm(
                `PERINGATAN: Apakah Anda yakin ingin menghapus permanen mentor "${mentor.name}"?\nData tidak dapat dikembalikan!`
            )
        ) {
            router.delete(route('admin.mentor.force-delete', mentor.id));
        }
    };

    const mentorList = mentors?.data || [];

    return (
        <DashboardLayout title="Kelola Data Mentor & Pembina">
            <Head title={`Kelola Mentor ${showTrash ? '(Tong Sampah) ' : ''}- Admin FKTP`} />

            <div className="space-y-6">
                {/* Header Title Section */}
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2 text-xs font-semibold text-blue-600 mb-1">
                            <Link href="/admin/dashboard" className="hover:underline">
                                Dashboard Admin
                            </Link>
                            <span>/</span>
                            <span className="text-slate-400">Kelola Mentor</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                            Manajemen Mentor & Pembimbing {showTrash && <span className="text-red-600">(Tong Sampah)</span>}
                        </h1>
                        <p className="text-sm text-slate-500 mt-1">
                            {showTrash
                                ? 'Daftar mentor yang berada di Tong Sampah.'
                                : 'Kelola data akun instruktur, pembina teknis, dan mentor ekstrakurikuler FKTP.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                        {/* Toggle Trash Button */}
                        <Link
                            href={route('admin.mentor.index', showTrash ? {} : { trash: 1 })}
                            className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold border transition-all ${
                                showTrash
                                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {showTrash ? 'inventory_2' : 'delete'}
                            </span>
                            <span>{showTrash ? 'Kembali ke Mentor Aktif' : `Tong Sampah (${trashCount})`}</span>
                        </Link>

                        {!showTrash && (
                            <button
                                type="button"
                                onClick={() => {
                                    createForm.reset();
                                    setIsCreateOpen(true);
                                }}
                                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#0054d6] hover:bg-blue-700 text-white font-semibold text-sm shadow-md shadow-blue-500/20 transition-all active:scale-95"
                            >
                                <span className="material-symbols-outlined text-[20px]">person_add</span>
                                <span>Tambah Mentor Baru</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Stats Cards Row */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">school</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Mentor</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.total_mentor} Orang</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">event_available</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Aktif Bimbingan</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.aktif_bimbingan} Orang</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">delete_sweep</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tong Sampah</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{trashCount} Mentor</div>
                        </div>
                    </div>
                </div>

                {/* Search Bar */}
                <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <form onSubmit={handleSearch} className="w-full sm:w-96 relative">
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari mentor berdasarkan nama, username, email..."
                            className="w-full pl-10 pr-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                        <span className="material-symbols-outlined text-[18px] text-slate-400 absolute left-3.5 top-3">
                            search
                        </span>
                    </form>

                    <span className="text-xs font-medium text-slate-400">
                        Menampilkan {mentorList.length} dari {mentors?.total || 0} data mentor
                    </span>
                </div>

                {/* Mentors Table */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 text-xs font-bold text-slate-400 uppercase tracking-wider">
                                    <th className="pb-4 pl-2">Profil Mentor</th>
                                    <th className="pb-4">Kontak (Email & HP)</th>
                                    <th className="pb-4 text-center">Kegiatan Binaan</th>
                                    <th className="pb-4">Status Akun</th>
                                    <th className="pb-4 pr-2 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50 text-sm">
                                {mentorList.length > 0 ? (
                                    mentorList.map((mentor) => (
                                        <tr key={mentor.id} className="hover:bg-slate-50/70 transition-colors">
                                            <td className="py-4 pl-2">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-10 h-10 rounded-full bg-purple-100 text-purple-700 font-bold flex items-center justify-center text-sm shrink-0">
                                                        {mentor.name.charAt(0).toUpperCase()}
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-slate-800">{mentor.name}</div>
                                                        <div className="text-xs text-slate-400">@{mentor.username}</div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4">
                                                <div className="text-slate-700 font-medium text-xs sm:text-sm">{mentor.email}</div>
                                                <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
                                                    <span className="material-symbols-outlined text-[14px]">call</span>
                                                    <span>{mentor.no_hp || 'Belum diisi'}</span>
                                                </div>
                                            </td>
                                            <td className="py-4 text-center">
                                                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-100">
                                                    <span className="material-symbols-outlined text-[14px]">event_note</span>
                                                    <span>{mentor.kegiatan_binaan_count || 0} Agenda</span>
                                                </span>
                                            </td>
                                            <td className="py-4">
                                                <span
                                                    className={`px-2.5 py-1 rounded-full text-xs font-bold border ${
                                                        showTrash
                                                            ? 'bg-red-50 text-red-700 border-red-200'
                                                            : 'bg-purple-50 text-purple-700 border border-purple-200'
                                                    }`}
                                                >
                                                    {showTrash ? 'Di Tong Sampah' : 'Mentor Resmi'}
                                                </span>
                                            </td>
                                            <td className="py-4 pr-2 text-right whitespace-nowrap">
                                                {showTrash ? (
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRestore(mentor)}
                                                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors"
                                                        >
                                                            <span className="material-symbols-outlined text-[16px]">restore_from_trash</span>
                                                            <span>Pulihkan</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleForceDelete(mentor)}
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
                                                            onClick={() => handleOpenEdit(mentor)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0054d6] text-xs font-semibold transition-colors"
                                                        >
                                                            <span className="material-symbols-outlined text-[16px]">edit</span>
                                                            <span>Edit</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(mentor)}
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors"
                                                        >
                                                            <span className="material-symbols-outlined text-[16px]">delete</span>
                                                            <span>Hapus</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={5} className="py-12 text-center text-slate-400">
                                            <span className="material-symbols-outlined text-4xl block mb-2 opacity-50">school</span>
                                            {showTrash ? 'Tong sampah mentor kosong.' : 'Belum ada data mentor yang terdaftar.'}
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Pagination */}
                {mentors?.links && mentors.links.length > 3 && (
                    <div className="flex items-center justify-center gap-2 mt-4">
                        {mentors.links.map((link, idx) => (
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
            </div>

            {/* Modal Tambah Mentor Baru */}
            {isCreateOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-[28px] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                                    <span className="material-symbols-outlined text-xl">person_add</span>
                                </div>
                                <div>
                                    <h3 className="font-bold text-lg text-slate-900">Tambah Data Mentor</h3>
                                    <p className="text-xs text-slate-400">Buat akun akses pembimbing / mentor baru</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setIsCreateOpen(false)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
                            >
                                <span className="material-symbols-outlined text-lg">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="space-y-4 mt-6">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Nama Lengkap & Gelar <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.name}
                                    onChange={(e) => createForm.setData('name', e.target.value)}
                                    placeholder="Contoh: Ir. Hendra Saputra, M.T."
                                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                                {createForm.errors.name && <p className="text-xs text-rose-500 mt-1">{createForm.errors.name}</p>}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                        Username <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={createForm.data.username}
                                        onChange={(e) => createForm.setData('username', e.target.value)}
                                        placeholder="hendra_iot"
                                        className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    />
                                    {createForm.errors.username && (
                                        <p className="text-xs text-rose-500 mt-1">{createForm.errors.username}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                        No. WhatsApp / HP
                                    </label>
                                    <input
                                        type="text"
                                        value={createForm.data.no_hp}
                                        onChange={(e) => createForm.setData('no_hp', e.target.value)}
                                        placeholder="081234567890"
                                        className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Email Resmi Mentor <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="email"
                                    value={createForm.data.email}
                                    onChange={(e) => createForm.setData('email', e.target.value)}
                                    placeholder="hendra@fktp.sch.id"
                                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                                {createForm.errors.email && <p className="text-xs text-rose-500 mt-1">{createForm.errors.email}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Password Akun <span className="text-rose-500">*</span>
                                </label>
                                <PasswordInput
                                    value={createForm.data.password}
                                    onChange={(e) => createForm.setData('password', e.target.value)}
                                    placeholder="Minimal 6 karakter"
                                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                                {createForm.errors.password && (
                                    <p className="text-xs text-rose-500 mt-1">{createForm.errors.password}</p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
                                <button
                                    type="button"
                                    onClick={() => setIsCreateOpen(false)}
                                    className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={createForm.processing}
                                    className="px-6 py-2.5 rounded-2xl bg-[#0054d6] hover:bg-blue-700 text-white font-semibold text-xs shadow-md shadow-blue-500/20 transition-all disabled:opacity-50"
                                >
                                    {createForm.processing ? 'Menyimpan...' : 'Simpan Akun Mentor'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Edit Mentor */}
            {isEditOpen && editingMentor && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-[28px] max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-100 relative">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                                    <span className="material-symbols-outlined text-xl">edit</span>
                                </div>
                                <div>
                                    <h3 className="font-bold text-lg text-slate-900">Edit Data Mentor</h3>
                                    <p className="text-xs text-slate-400">Perbarui profil atau reset password mentor</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setIsEditOpen(false);
                                    setEditingMentor(null);
                                }}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center transition-colors"
                            >
                                <span className="material-symbols-outlined text-lg">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleEditSubmit} className="space-y-4 mt-6">
                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Nama Lengkap & Gelar <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.name}
                                    onChange={(e) => editForm.setData('name', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                                {editForm.errors.name && <p className="text-xs text-rose-500 mt-1">{editForm.errors.name}</p>}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                        Username <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.data.username}
                                        onChange={(e) => editForm.setData('username', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    />
                                    {editForm.errors.username && (
                                        <p className="text-xs text-rose-500 mt-1">{editForm.errors.username}</p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                        No. WhatsApp / HP
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.data.no_hp}
                                        onChange={(e) => editForm.setData('no_hp', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Email Resmi Mentor <span className="text-rose-500">*</span>
                                </label>
                                <input
                                    type="email"
                                    value={editForm.data.email}
                                    onChange={(e) => editForm.setData('email', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                                {editForm.errors.email && <p className="text-xs text-rose-500 mt-1">{editForm.errors.email}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                    Password Baru (Opsional)
                                </label>
                                <PasswordInput
                                    value={editForm.data.password}
                                    onChange={(e) => editForm.setData('password', e.target.value)}
                                    placeholder="Kosongkan bila tidak ingin diubah"
                                    className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                                {editForm.errors.password && (
                                    <p className="text-xs text-rose-500 mt-1">{editForm.errors.password}</p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 mt-6">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsEditOpen(false);
                                        setEditingMentor(null);
                                    }}
                                    className="px-5 py-2.5 rounded-2xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editForm.processing}
                                    className="px-6 py-2.5 rounded-2xl bg-[#0054d6] hover:bg-blue-700 text-white font-semibold text-xs shadow-md shadow-blue-500/20 transition-all disabled:opacity-50"
                                >
                                    {editForm.processing ? 'Menyimpan...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
