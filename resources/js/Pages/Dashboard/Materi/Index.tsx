import { useState } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

interface Kegiatan {
    id: number;
    nama_kegiatan: string;
}

interface MateriItem {
    id: number;
    judul: string;
    slug?: string;
    kategori: string;
    deskripsi: string | null;
    file_url: string | null;
    status?: string;
    created_at?: string;
    kegiatan_id?: number | null;
    kegiatan?: Kegiatan;
    uploader?: {
        id: number;
        name: string;
    };
    divisi?: string;
    pengunggah?: string;
    ukuran?: string;
    tanggal?: string;
}

interface Props {
    materiList: MateriItem[];
    sampleMateri: MateriItem[];
    kegiatanList: Kegiatan[];
    canUpload: boolean;
    canDelete?: boolean;
    showTrash?: boolean;
    trashCount?: number;
}

function getFileInfo(url?: string | null) {
    if (!url || url === '#') return null;
    const cleanUrl = url.split('?')[0].toLowerCase();
    if (cleanUrl.endsWith('.xlsx') || cleanUrl.endsWith('.xls')) {
        return {
            label: 'Excel (.xlsx)',
            icon: 'table_chart',
            badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100',
        };
    }
    if (cleanUrl.endsWith('.docx') || cleanUrl.endsWith('.doc')) {
        return {
            label: 'Word (.docx)',
            icon: 'description',
            badgeClass: 'bg-blue-50 text-blue-700 border-blue-200 hover:bg-blue-100',
        };
    }
    if (cleanUrl.endsWith('.pdf')) {
        return {
            label: 'PDF',
            icon: 'picture_as_pdf',
            badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100',
        };
    }
    return {
        label: 'Tautan Berkas',
        icon: 'link',
        badgeClass: 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100',
    };
}

export default function MateriIndex({
    materiList = [],
    sampleMateri = [],
    kegiatanList = [],
    canUpload = false,
    canDelete = false,
    showTrash = false,
    trashCount = 0,
}: Props) {
    const [activeTab, setActiveTab] = useState<'semua' | 'modul' | 'kumpul' | 'pdh'>('semua');
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingItem, setEditingItem] = useState<MateriItem | null>(null);

    const createForm = useForm<{
        judul: string;
        kategori: string;
        deskripsi: string;
        kegiatan_id: string;
        berkas: File | null;
        file_url: string;
    }>({
        judul: '',
        kategori: 'Modul Riset',
        deskripsi: '',
        kegiatan_id: '',
        berkas: null,
        file_url: '',
    });

    const editForm = useForm<{
        judul: string;
        kategori: string;
        deskripsi: string;
        kegiatan_id: string;
        berkas: File | null;
        file_url: string;
    }>({
        judul: '',
        kategori: 'Modul Riset',
        deskripsi: '',
        kegiatan_id: '',
        berkas: null,
        file_url: '',
    });

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post(route('dashboard.materi.store'), {
            forceFormData: true,
            onSuccess: () => {
                setShowUploadModal(false);
                createForm.reset();
            },
        });
    };

    const handleOpenEdit = (item: MateriItem) => {
        setEditingItem(item);
        editForm.setData({
            judul: item.judul,
            kategori: item.kategori,
            deskripsi: item.deskripsi || '',
            kegiatan_id: item.kegiatan_id ? String(item.kegiatan_id) : '',
            berkas: null,
            file_url: item.file_url || '',
        });
        setShowEditModal(true);
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem) return;

        editForm.post(route('dashboard.materi.update', editingItem.id), {
            forceFormData: true,
            onSuccess: () => {
                setShowEditModal(false);
                setEditingItem(null);
            },
        });
    };

    const handleDelete = (item: MateriItem) => {
        if (confirm(`Pindahkan materi "${item.judul}" ke Tong Sampah?`)) {
            router.delete(route('dashboard.materi.destroy', item.id));
        }
    };

    const handleRestore = (item: MateriItem) => {
        if (confirm(`Pulihkan materi "${item.judul}" dari tong sampah?`)) {
            router.post(route('dashboard.materi.restore', item.id));
        }
    };

    const handleForceDelete = (item: MateriItem) => {
        if (
            confirm(
                `PERINGATAN: Apakah Anda yakin ingin menghapus permanen "${item.judul}"?\nData tidak dapat dikembalikan!`
            )
        ) {
            router.delete(route('dashboard.materi.force-delete', item.id));
        }
    };

    const displayList = materiList;

    const filteredMateri = displayList.filter((item) => {
        if (activeTab === 'modul') return item.kategori.toLowerCase().includes('modul') || item.kategori.toLowerCase().includes('riset');
        if (activeTab === 'kumpul') return item.kategori.toLowerCase().includes('kumpul');
        if (activeTab === 'pdh') return item.kategori.toLowerCase().includes('pdh') || item.kategori.toLowerCase().includes('desain');
        return true;
    });

    return (
        <DashboardLayout title="Materi & Draft Kegiatan">
            <Head title="Materi & Draft - Dashboard FKTP" />

            <div className="flex flex-col gap-6">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-2">
                            <span className="material-symbols-outlined text-[15px]">auto_stories</span>
                            <span>Materi & Modul Pelatihan</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
                            Materi & Draft Modul {showTrash && <span className="text-red-600">(Baru Dihapus)</span>}
                        </h1>
                        <p className="text-sm sm:text-base text-slate-500 mt-1">
                            {showTrash
                                ? 'Daftar modul praktikum dan draft yang berada di Tong Sampah.'
                                : 'Arsip materi praktikum, modul pembelajaran IoT/Robotika, dan draft desain seragam FKTP.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                        {canUpload && !showTrash && (
                            <a
                                href={route('dashboard.materi.export')}
                                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold border border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-all"
                            >
                                <span className="material-symbols-outlined text-[18px]">download</span>
                                <span>Ekspor Materi</span>
                            </a>
                        )}

                        {/* Toggle Baru Dihapus Button (Hanya Admin & Pengurus) */}
                        {canDelete && (
                            <Link
                                href={route('dashboard.materi', showTrash ? {} : { trash: 1 })}
                                className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold border transition-all ${
                                    showTrash
                                        ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                <span className="material-symbols-outlined text-[18px]">
                                    {showTrash ? 'inventory_2' : 'delete'}
                                </span>
                                <span>{showTrash ? 'Kembali ke Materi Aktif' : `Baru Dihapus (${trashCount})`}</span>
                            </Link>
                        )}

                        {canUpload && !showTrash && (
                            <button
                                type="button"
                                onClick={() => setShowUploadModal(true)}
                                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#0054d6] hover:bg-blue-700 text-white font-semibold text-sm shadow-md shadow-blue-500/20 transition-all active:scale-95"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                </svg>
                                <span>Unggah Materi Baru</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0054d6] flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">menu_book</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Modul & Draft</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{displayList.length} Berkas</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">science</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Modul Praktikum</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">
                                {displayList.filter((m) => m.kategori.toLowerCase().includes('modul') || m.kategori.toLowerCase().includes('riset')).length} Berkas
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">palette</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Desain & Grafis</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">
                                {displayList.filter((m) => m.kategori.toLowerCase().includes('pdh') || m.kategori.toLowerCase().includes('desain')).length} File
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">folder_zip</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Materi Kumpul</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">
                                {displayList.filter((m) => m.kategori.toLowerCase().includes('kumpul')).length} File
                            </div>
                        </div>
                    </div>
                </div>

                {/* Tabs Filter */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {[
                        { id: 'semua', label: 'Semua Materi' },
                        { id: 'modul', label: 'Modul Riset & Praktikum' },
                        { id: 'kumpul', label: 'Materi Kumpul Rutin' },
                        { id: 'pdh', label: 'Draft Desain PDH' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-all shrink-0 ${
                                activeTab === tab.id
                                    ? 'bg-[#0054d6] text-white shadow-md shadow-blue-500/20'
                                    : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Materials Grid */}
                {filteredMateri.length === 0 ? (
                    <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm">
                        <div className="w-14 h-14 mx-auto rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                            <span className="material-symbols-outlined text-3xl">
                                {showTrash ? 'auto_delete' : 'folder_off'}
                            </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-700">
                            {showTrash ? 'Tong sampah materi kosong' : 'Belum Ada Materi pada Kategori Ini'}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                            {showTrash
                                ? 'Tidak ada berkas materi atau modul di tong sampah.'
                                : 'Silakan klik tombol Unggah Materi Baru di atas untuk menambahkan modul praktikum atau draft.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                        {filteredMateri.map((item) => (
                            <div
                                key={item.id}
                                className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition-shadow"
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-3 mb-3">
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                                item.kategori.toLowerCase().includes('pdh')
                                                    ? 'bg-purple-50 text-purple-700 border border-purple-200'
                                                    : item.kategori.toLowerCase().includes('modul')
                                                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                                    : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                            }`}
                                        >
                                            {item.kategori}
                                        </span>
                                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${showTrash ? 'bg-red-50 text-red-700 border-red-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>
                                            {showTrash ? 'Di Tong Sampah' : 'Aktif'}
                                        </span>
                                    </div>

                                    <h3 className="text-lg font-bold text-slate-800 line-clamp-1">{item.judul}</h3>
                                    <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                                        {item.deskripsi || 'Tidak ada deskripsi rinci untuk berkas ini.'}
                                    </p>

                                    {item.kegiatan && (
                                        <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 text-slate-600 text-xs font-medium">
                                            <span className="material-symbols-outlined text-[15px]">event</span>
                                            <span className="truncate">{item.kegiatan.nama_kegiatan}</span>
                                        </div>
                                    )}
                                </div>

                                <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                                    <div className="text-xs text-slate-400">
                                        Oleh: <span className="font-semibold text-slate-600">{item.uploader?.name || item.pengunggah || 'Mentor FKTP'}</span>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        {item.file_url && item.file_url !== '#' && (
                                            (() => {
                                                const info = getFileInfo(item.file_url);
                                                return (
                                                    <a
                                                        href={route('dashboard.materi.download', item.id)}
                                                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${info?.badgeClass || 'bg-blue-50 text-[#0054d6] border-blue-200'}`}
                                                        title="Unduh / Buka Dokumen"
                                                    >
                                                        <span className="material-symbols-outlined text-[15px]">{info?.icon || 'download'}</span>
                                                        <span>{info?.label || 'Unduh'}</span>
                                                    </a>
                                                );
                                            })()
                                        )}

                                        {showTrash ? (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => handleRestore(item)}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors"
                                                    title="Pulihkan materi"
                                                >
                                                    <span className="material-symbols-outlined text-[15px]">restore_from_trash</span>
                                                    <span>Pulihkan</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleForceDelete(item)}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors"
                                                    title="Hapus permanen"
                                                >
                                                    <span className="material-symbols-outlined text-[15px]">delete_forever</span>
                                                    <span>Permanen</span>
                                                </button>
                                            </>
                                        ) : (
                                            <>
                                                {canUpload && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleOpenEdit(item)}
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                                                    >
                                                        <span className="material-symbols-outlined text-[15px]">edit</span>
                                                        <span>Edit</span>
                                                    </button>
                                                )}
                                                {canDelete && (
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDelete(item)}
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors"
                                                    >
                                                        <span className="material-symbols-outlined text-[15px]">delete</span>
                                                        <span>Hapus</span>
                                                    </button>
                                                )}
                                            </>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal Upload Materi */}
            {showUploadModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <h3 className="text-lg font-bold text-slate-800">Unggah Materi atau Draft Baru</h3>
                            <button
                                type="button"
                                onClick={() => setShowUploadModal(false)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
                            >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="mt-5 flex flex-col gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Judul Materi / Draft <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.judul}
                                    onChange={(e) => createForm.setData('judul', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Contoh: Modul IoT Sensor BME280 atau Draft Desain PDH 2026"
                                    required
                                />
                                {createForm.errors.judul && (
                                    <p className="text-xs text-red-500 mt-1">{createForm.errors.judul}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Kategori <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={createForm.data.kategori}
                                        onChange={(e) => createForm.setData('kategori', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="Modul Riset">Modul Riset</option>
                                        <option value="Materi Kumpul Rutin">Materi Kumpul Rutin</option>
                                        <option value="Draft Desain PDH">Draft Desain PDH</option>
                                        <option value="Panduan Lomba">Panduan Lomba</option>
                                        <option value="Lainnya">Lainnya</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Kegiatan Terkait
                                    </label>
                                    <select
                                        value={createForm.data.kegiatan_id}
                                        onChange={(e) => createForm.setData('kegiatan_id', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="">-- Umum / Tanpa Kegiatan --</option>
                                        {kegiatanList.map((k) => (
                                            <option key={k.id} value={k.id}>
                                                {k.nama_kegiatan}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Deskripsi Singkat
                                </label>
                                <textarea
                                    value={createForm.data.deskripsi}
                                    onChange={(e) => createForm.setData('deskripsi', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Rangkuman topik bahasan, alat bahan, atau spesifikasi berkas..."
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Unggah Berkas Materi / Modul (Word Docs, Excel, PDF)
                                </label>
                                <div className="p-3.5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70">
                                    <p className="text-[11px] text-slate-500 mb-2 leading-relaxed">
                                        Mendukung dokumen Microsoft Word (<strong>.doc, .docx</strong>), Excel Spreadsheet (<strong>.xls, .xlsx</strong>), dan PDF (<strong>.pdf</strong>) hingga maks 20MB.
                                    </p>
                                    <input
                                        type="file"
                                        accept=".doc,.docx,.xls,.xlsx,.pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/pdf"
                                        onChange={(e) => {
                                            if (e.target.files && e.target.files[0]) {
                                                createForm.setData('berkas', e.target.files[0]);
                                            }
                                        }}
                                        className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#0054d6] file:text-white hover:file:bg-blue-700 cursor-pointer"
                                    />
                                    {createForm.data.berkas && (
                                        <div className="mt-2.5 flex items-center gap-2 text-xs text-emerald-700 font-medium bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                                            <span className="material-symbols-outlined text-[16px]">check_circle</span>
                                            <span className="truncate">File dipilih: {createForm.data.berkas.name} ({(createForm.data.berkas.size / 1024).toFixed(1)} KB)</span>
                                        </div>
                                    )}
                                    {createForm.errors.berkas && (
                                        <p className="text-xs text-red-500 mt-1">{createForm.errors.berkas}</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Atau Link / URL Eksternal (Opsional)
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.file_url}
                                    onChange={(e) => createForm.setData('file_url', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="https://drive.google.com/... (jika berkas dihosting di Google Drive)"
                                />
                            </div>

                            <div className="flex items-center justify-end gap-3 mt-3">
                                <button
                                    type="button"
                                    onClick={() => setShowUploadModal(false)}
                                    className="px-5 py-2.5 rounded-xl text-slate-600 hover:bg-slate-100 text-sm font-semibold transition-colors"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={createForm.processing}
                                    className="px-6 py-2.5 rounded-xl bg-[#0054d6] hover:bg-blue-700 text-white text-sm font-semibold shadow-md transition-all disabled:opacity-50"
                                >
                                    {createForm.processing ? 'Menyimpan...' : 'Simpan Materi'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Edit Materi */}
            {showEditModal && editingItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Edit Materi / Draft</h3>
                                <p className="text-xs text-slate-400">Perbarui judul, kategori, atau tautan berkas</p>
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
                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Judul Materi / Draft <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.judul}
                                    onChange={(e) => editForm.setData('judul', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                                {editForm.errors.judul && (
                                    <p className="text-xs text-red-500 mt-1">{editForm.errors.judul}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Kategori <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={editForm.data.kategori}
                                        onChange={(e) => editForm.setData('kategori', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="Modul Riset">Modul Riset</option>
                                        <option value="Materi Kumpul Rutin">Materi Kumpul Rutin</option>
                                        <option value="Draft Desain PDH">Draft Desain PDH</option>
                                        <option value="Panduan Lomba">Panduan Lomba</option>
                                        <option value="Lainnya">Lainnya</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Kegiatan Terkait
                                    </label>
                                    <select
                                        value={editForm.data.kegiatan_id}
                                        onChange={(e) => editForm.setData('kegiatan_id', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="">-- Umum / Tanpa Kegiatan --</option>
                                        {kegiatanList.map((k) => (
                                            <option key={k.id} value={k.id}>
                                                {k.nama_kegiatan}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Deskripsi Singkat
                                </label>
                                <textarea
                                    value={editForm.data.deskripsi}
                                    onChange={(e) => editForm.setData('deskripsi', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Unggah Berkas Materi / Modul (Word Docs, Excel, PDF)
                                </label>
                                <div className="p-3.5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70">
                                    {editingItem.file_url && editingItem.file_url !== '#' && (
                                        <div className="mb-2 pb-2 border-b border-slate-200 flex items-center justify-between">
                                            <div className="flex items-center gap-1.5 text-xs text-slate-600 truncate">
                                                <span className="material-symbols-outlined text-[16px] text-blue-600">attachment</span>
                                                <span className="truncate">Berkas lampiran aktif:</span>
                                            </div>
                                            <a
                                                href={editingItem.file_url}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="text-xs font-semibold text-[#0054d6] hover:underline shrink-0 ml-2"
                                            >
                                                Lihat / Unduh
                                            </a>
                                        </div>
                                    )}
                                    <p className="text-[11px] text-slate-500 mb-2 leading-relaxed">
                                        Pilih file baru jika ingin mengganti dokumen Word (<strong>.doc, .docx</strong>), Excel (<strong>.xls, .xlsx</strong>), atau PDF (<strong>.pdf</strong>). Maks 20MB.
                                    </p>
                                    <input
                                        type="file"
                                        accept=".doc,.docx,.xls,.xlsx,.pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/pdf"
                                        onChange={(e) => {
                                            if (e.target.files && e.target.files[0]) {
                                                editForm.setData('berkas', e.target.files[0]);
                                            }
                                        }}
                                        className="w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-[#0054d6] file:text-white hover:file:bg-blue-700 cursor-pointer"
                                    />
                                    {editForm.data.berkas && (
                                        <div className="mt-2.5 flex items-center gap-2 text-xs text-emerald-700 font-medium bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-200">
                                            <span className="material-symbols-outlined text-[16px]">check_circle</span>
                                            <span className="truncate">File baru: {editForm.data.berkas.name} ({(editForm.data.berkas.size / 1024).toFixed(1)} KB)</span>
                                        </div>
                                    )}
                                    {editForm.errors.berkas && (
                                        <p className="text-xs text-red-500 mt-1">{editForm.errors.berkas}</p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Atau Link / URL Eksternal (Opsional)
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.file_url}
                                    onChange={(e) => editForm.setData('file_url', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="https://drive.google.com/..."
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
        </DashboardLayout>
    );
}
