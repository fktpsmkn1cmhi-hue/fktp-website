import { useState } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

interface Kegiatan {
    id: number;
    nama_kegiatan: string;
}

interface DokumentasiItem {
    id: number;
    kegiatan_id: number | null;
    uploader_id: number;
    judul: string;
    file_path: string;
    tipe: 'foto' | 'video' | string;
    caption: string | null;
    is_public: boolean;
    created_at: string;
    kegiatan?: Kegiatan;
    uploader?: {
        id: number;
        name: string;
    };
}

interface PaginatedData<T> {
    data: T[];
    links: { url: string | null; label: string; active: boolean }[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
}

interface Props {
    dokumentasiList: PaginatedData<DokumentasiItem>;
    stats: {
        total: number;
        foto: number;
        video: number;
        kegiatan_terdokumentasi: number;
    };
    kegiatanList: Kegiatan[];
    canUpload: boolean;
    showTrash?: boolean;
    trashCount?: number;
}

export default function DokumentasiIndex({
    dokumentasiList,
    stats,
    kegiatanList = [],
    canUpload = false,
    showTrash = false,
    trashCount = 0,
}: Props) {
    const [selectedTipe, setSelectedTipe] = useState<'semua' | 'foto' | 'video'>('semua');
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingItem, setEditingItem] = useState<DokumentasiItem | null>(null);
    const [previewItem, setPreviewItem] = useState<DokumentasiItem | null>(null);

    const [createMode, setCreateMode] = useState<'upload' | 'url'>('upload');
    const [editMode, setEditMode] = useState<'upload' | 'url'>('upload');
    const [createFilePreview, setCreateFilePreview] = useState<string | null>(null);
    const [editFilePreview, setEditFilePreview] = useState<string | null>(null);

    const createForm = useForm<{
        kegiatan_id: string;
        judul: string;
        tipe: string;
        berkas: File | null;
        file_path: string;
        caption: string;
        is_public: boolean;
    }>({
        kegiatan_id: '',
        judul: '',
        tipe: 'foto',
        berkas: null,
        file_path: '',
        caption: '',
        is_public: true,
    });

    const editForm = useForm<{
        kegiatan_id: string;
        judul: string;
        tipe: string;
        berkas: File | null;
        file_path: string;
        caption: string;
        is_public: boolean;
    }>({
        kegiatan_id: '',
        judul: '',
        tipe: 'foto',
        berkas: null,
        file_path: '',
        caption: '',
        is_public: true,
    });

    const handleCreateFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (file) {
            const isVideo = file.type.startsWith('video/') || file.name.match(/\.(mp4|mov|avi|webm|mkv)$/i);
            createForm.setData((prev) => ({
                ...prev,
                berkas: file,
                tipe: isVideo ? 'video' : 'foto',
            }));
            const url = URL.createObjectURL(file);
            setCreateFilePreview(url);
        } else {
            createForm.setData('berkas', null);
            setCreateFilePreview(null);
        }
    };

    const handleEditFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (file) {
            const isVideo = file.type.startsWith('video/') || file.name.match(/\.(mp4|mov|avi|webm|mkv)$/i);
            editForm.setData((prev) => ({
                ...prev,
                berkas: file,
                tipe: isVideo ? 'video' : 'foto',
            }));
            const url = URL.createObjectURL(file);
            setEditFilePreview(url);
        } else {
            editForm.setData('berkas', null);
            setEditFilePreview(null);
        }
    };

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post(route('dashboard.dokumentasi.store'), {
            forceFormData: true,
            onSuccess: () => {
                setShowUploadModal(false);
                createForm.reset();
                setCreateFilePreview(null);
            },
        });
    };

    const handleOpenEdit = (item: DokumentasiItem) => {
        setEditingItem(item);
        setEditMode('upload');
        setEditFilePreview(null);
        editForm.setData({
            kegiatan_id: item.kegiatan_id ? String(item.kegiatan_id) : '',
            judul: item.judul,
            tipe: item.tipe,
            berkas: null,
            file_path: item.file_path,
            caption: item.caption || '',
            is_public: item.is_public,
        });
        setShowEditModal(true);
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem) return;

        editForm.post(route('dashboard.dokumentasi.update', editingItem.id), {
            forceFormData: true,
            onSuccess: () => {
                setShowEditModal(false);
                setEditingItem(null);
                editForm.reset();
                setEditFilePreview(null);
            },
        });
    };

    const handleDelete = (item: DokumentasiItem) => {
        if (confirm(`Pindahkan dokumentasi "${item.judul}" ke Tong Sampah?`)) {
            router.delete(route('dashboard.dokumentasi.destroy', item.id));
        }
    };

    const handleRestore = (item: DokumentasiItem) => {
        if (confirm(`Pulihkan dokumentasi "${item.judul}" dari tong sampah?`)) {
            router.post(route('dashboard.dokumentasi.restore', item.id));
        }
    };

    const handleForceDelete = (item: DokumentasiItem) => {
        if (
            confirm(
                `PERINGATAN: Apakah Anda yakin ingin menghapus permanen "${item.judul}"?\nData tidak dapat dikembalikan!`
            )
        ) {
            router.delete(route('dashboard.dokumentasi.force-delete', item.id));
        }
    };

    const items = dokumentasiList?.data || [];
    const filteredItems = items.filter((item) => {
        if (selectedTipe === 'foto') return item.tipe === 'foto';
        if (selectedTipe === 'video') return item.tipe === 'video';
        return true;
    });

    return (
        <DashboardLayout title="Dokumentasi Kegiatan">
            <Head title="Dokumentasi Internal - Dashboard FKTP" />

            <div className="flex flex-col gap-6">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-2">
                            <span className="material-symbols-outlined text-[15px]">photo_library</span>
                            <span>Arsip Foto & Video Internal</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
                            Dokumentasi Internal Kegiatan {showTrash && <span className="text-red-600">(Baru Dihapus)</span>}
                        </h1>
                        <p className="text-sm sm:text-base text-slate-500 mt-1">
                            {showTrash
                                ? 'Daftar dokumentasi foto dan video yang berada di Tong Sampah.'
                                : 'Galeri dokumentasi kegiatan, latihan rutin, riset teknologi, dan workshop FKTP.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                        {/* Toggle Trash Button */}
                        <Link
                            href={route('dashboard.dokumentasi', showTrash ? {} : { trash: 1 })}
                            className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold border transition-all ${
                                showTrash
                                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {showTrash ? 'inventory_2' : 'delete'}
                            </span>
                            <span>{showTrash ? 'Kembali ke Dokumentasi Aktif' : `Baru Dihapus (${trashCount})`}</span>
                        </Link>

                        {canUpload && !showTrash && (
                            <button
                                type="button"
                                onClick={() => setShowUploadModal(true)}
                                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#0054d6] hover:bg-blue-700 text-white font-semibold text-sm shadow-md shadow-blue-500/20 transition-all active:scale-95"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                </svg>
                                <span>Unggah Dokumentasi</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0054d6] flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">photo_library</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Berkas</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.total} Media</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">image</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Foto Kegiatan</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.foto} Foto</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">videocam</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Video Kegiatan</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.video} Video</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">event_available</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Terdokumentasi</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">
                                {stats.kegiatan_terdokumentasi} Kegiatan
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filter Controls */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {[
                        { id: 'semua', label: 'Semua Media' },
                        { id: 'foto', label: 'Foto Dokumentasi' },
                        { id: 'video', label: 'Video Dokumentasi' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setSelectedTipe(tab.id as any)}
                            className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-all shrink-0 ${
                                selectedTipe === tab.id
                                    ? 'bg-[#0054d6] text-white shadow-md shadow-blue-500/20'
                                    : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Grid Galeri */}
                {filteredItems.length === 0 ? (
                    <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm">
                        <div className="w-14 h-14 mx-auto rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                            <span className="material-symbols-outlined text-3xl">
                                {showTrash ? 'auto_delete' : 'no_photography'}
                            </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-700">
                            {showTrash ? 'Tong sampah dokumentasi kosong' : 'Belum Ada Dokumentasi'}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                            {showTrash
                                ? 'Tidak ada berkas foto atau video di tong sampah.'
                                : 'Unggah dokumentasi foto atau rekaman kegiatan ekskul FKTP melalui tombol di atas.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                        {filteredItems.map((item) => (
                            <div
                                key={item.id}
                                className="bg-white rounded-3xl overflow-hidden shadow-sm border border-slate-100 hover:shadow-md transition-shadow group flex flex-col justify-between"
                            >
                                <div>
                                    <div
                                        className="relative aspect-video bg-slate-900 overflow-hidden cursor-pointer"
                                        onClick={() => setPreviewItem(item)}
                                    >
                                        <img
                                            src={item.file_path}
                                            alt={item.judul}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                            onError={(e) => {
                                                const target = e.currentTarget;
                                                target.src =
                                                    'https://placehold.co/600x400/0054d6/ffffff?text=' +
                                                    encodeURIComponent(item.judul);
                                            }}
                                        />
                                        {item.tipe === 'video' || item.file_path.match(/\.(mp4|webm|mov|avi|mkv)($|\?)/i) ? (
                                            <div className="w-full h-full flex items-center justify-center bg-slate-900 relative">
                                                <video
                                                    src={item.file_path}
                                                    className="w-full h-full object-cover opacity-80"
                                                    preload="metadata"
                                                />
                                                <div className="absolute inset-0 flex items-center justify-center">
                                                    <span className="w-12 h-12 rounded-full bg-blue-600/80 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                                        <span className="material-symbols-outlined text-[28px]">play_arrow</span>
                                                    </span>
                                                </div>
                                            </div>
                                        ) : (
                                            <img
                                                src={item.file_path}
                                                alt={item.judul}
                                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                                onError={(e) => {
                                                    const target = e.currentTarget;
                                                    target.src =
                                                        'https://placehold.co/600x400/0054d6/ffffff?text=' +
                                                        encodeURIComponent(item.judul);
                                                }}
                                            />
                                        )}
                                        <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-black/60 backdrop-blur-md text-white text-[11px] font-semibold uppercase">
                                            {item.tipe}
                                        </span>
                                        {showTrash && (
                                            <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-red-600/80 backdrop-blur-md text-white text-[11px] font-semibold">
                                                Tong Sampah
                                            </span>
                                        )}
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                                            <span className="text-white text-xs font-medium flex items-center gap-1">
                                                <span className="material-symbols-outlined text-[16px]">visibility</span>
                                                Lihat Pratinjau
                                            </span>
                                        </div>
                                    </div>

                                    <div className="p-5">
                                        <h3 className="font-bold text-slate-800 text-base line-clamp-1 group-hover:text-[#0054d6] transition-colors">
                                            {item.judul}
                                        </h3>
                                        <p className="text-xs text-slate-400 mt-1 line-clamp-2 leading-relaxed">
                                            {item.caption || 'Tanpa keterangan tambahan.'}
                                        </p>
                                    </div>
                                </div>

                                <div className="px-5 pb-5 pt-2 border-t border-slate-50 flex items-center justify-between text-xs text-slate-400">
                                    <span className="truncate max-w-[130px]">
                                        {item.kegiatan?.nama_kegiatan || 'Kegiatan FKTP'}
                                    </span>

                                    {showTrash ? (
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => handleRestore(item)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors"
                                                title="Pulihkan data"
                                            >
                                                <span className="material-symbols-outlined text-[15px]">restore_from_trash</span>
                                                <span>Pulihkan</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleForceDelete(item)}
                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors"
                                                title="Hapus permanen"
                                            >
                                                <span className="material-symbols-outlined text-[15px]">delete_forever</span>
                                                <span>Permanen</span>
                                            </button>
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-1">
                                            <a
                                                href={route('dashboard.dokumentasi.download', item.id)}
                                                className="inline-flex items-center gap-1 px-2.5 h-8 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors"
                                                title="Unduh dokumentasi"
                                            >
                                                <span className="material-symbols-outlined text-[16px]">download</span>
                                                <span>Unduh</span>
                                            </a>
                                            {canUpload && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenEdit(item)}
                                                    className="w-8 h-8 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
                                                    title="Edit dokumentasi"
                                                >
                                                    <span className="material-symbols-outlined text-[16px]">edit</span>
                                                </button>
                                            )}
                                            {canUpload && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(item)}
                                                    className="w-8 h-8 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition-colors"
                                                    title="Pindahkan ke Baru Dihapus"
                                                >
                                                    <span className="material-symbols-outlined text-[16px]">delete</span>
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}

                {/* Pagination */}
                {dokumentasiList?.links && dokumentasiList.links.length > 3 && (
                    <div className="flex items-center justify-center gap-1.5 pt-4">
                        {dokumentasiList.links.map((link, idx) => (
                            <Link
                                key={idx}
                                href={link.url || '#'}
                                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors ${
                                    link.active
                                        ? 'bg-[#0054d6] text-white'
                                        : link.url
                                        ? 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                                        : 'bg-slate-50 text-slate-300 cursor-not-allowed'
                                }`}
                                dangerouslySetInnerHTML={{ __html: link.label }}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* Modal Preview */}
            {previewItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl overflow-hidden max-w-2xl w-full shadow-2xl border border-slate-100">
                        <div className="relative aspect-video bg-black flex items-center justify-center">
                            <img
                                src={previewItem.file_path}
                                alt={previewItem.judul}
                                className="max-h-full max-w-full object-contain"
                                onError={(e) => {
                                    const target = e.currentTarget;
                                    target.src =
                                        'https://placehold.co/800x600/0054d6/ffffff?text=' +
                                        encodeURIComponent(previewItem.judul);
                                }}
                            />
                            {previewItem.tipe === 'video' || previewItem.file_path.match(/\.(mp4|webm|mov|avi|mkv)($|\?)/i) ? (
                                <video
                                    src={previewItem.file_path}
                                    controls
                                    autoPlay
                                    className="max-h-full max-w-full object-contain"
                                />
                            ) : (
                                <img
                                    src={previewItem.file_path}
                                    alt={previewItem.judul}
                                    className="max-h-full max-w-full object-contain"
                                    onError={(e) => {
                                        const target = e.currentTarget;
                                        target.src =
                                            'https://placehold.co/800x600/0054d6/ffffff?text=' +
                                            encodeURIComponent(previewItem.judul);
                                    }}
                                />
                            )}
                            <button
                                type="button"
                                onClick={() => setPreviewItem(null)}
                                className="absolute top-4 right-4 w-9 h-9 rounded-full bg-black/60 hover:bg-black/80 text-white flex items-center justify-center transition-colors"
                            >
                                <span className="material-symbols-outlined text-[20px]">close</span>
                            </button>
                        </div>
                        <div className="p-6">
                            <div className="flex items-center gap-2 mb-2">
                                <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-[#0054d6] text-xs font-bold uppercase">
                                    {previewItem.tipe}
                                </span>
                                <span className="text-xs text-slate-400">
                                    {previewItem.kegiatan?.nama_kegiatan || 'Kegiatan FKTP'}
                                </span>
                            </div>
                            <h3 className="text-xl font-bold text-slate-800">{previewItem.judul}</h3>
                            {previewItem.caption && (
                                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{previewItem.caption}</p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Upload Dokumentasi */}
            {showUploadModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <h3 className="text-lg font-bold text-slate-800">Unggah Dokumentasi Kegiatan</h3>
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
                                    Judul Dokumentasi <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.judul}
                                    onChange={(e) => createForm.setData('judul', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Contoh: Dokumentasi Workshop IoT Sesi Hands-On Sensor"
                                    required
                                />
                                {createForm.errors.judul && (
                                    <p className="text-xs text-red-500 mt-1">{createForm.errors.judul}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Tipe Media <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={createForm.data.tipe}
                                        onChange={(e) => createForm.setData('tipe', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="foto">Foto</option>
                                        <option value="video">Video</option>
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
                                        <option value="">-- Tanpa Kegiatan Khusus --</option>
                                        {kegiatanList.map((k) => (
                                            <option key={k.id} value={k.id}>
                                                {k.nama_kegiatan}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Pilihan Sumber File */}
                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                                <div className="flex items-center justify-between mb-3">
                                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                        Sumber Berkas (Foto / Video) <span className="text-red-500">*</span>
                                    </label>
                                    <div className="flex rounded-xl bg-slate-200/70 p-0.5 text-xs font-semibold">
                                        <button
                                            type="button"
                                            onClick={() => setCreateMode('upload')}
                                            className={`px-3 py-1 rounded-lg transition-all ${
                                                createMode === 'upload' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                                            }`}
                                        >
                                            Upload File
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCreateMode('url')}
                                            className={`px-3 py-1 rounded-lg transition-all ${
                                                createMode === 'url' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                                            }`}
                                        >
                                            Tautan URL
                                        </button>
                                    </div>
                                </div>

                                {createMode === 'upload' ? (
                                    <div className="space-y-2">
                                        <input
                                            type="file"
                                            accept="image/*,video/*"
                                            onChange={handleCreateFileChange}
                                            className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                                        />
                                        <p className="text-[11px] text-slate-500">
                                            Mendukung Foto (JPG, PNG, WEBP) & Video (MP4, MOV, WEBM) hingga maks 50MB.
                                        </p>
                                        {createFilePreview && (
                                            <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 aspect-video bg-black flex items-center justify-center">
                                                {createForm.data.tipe === 'video' ? (
                                                    <video src={createFilePreview} controls className="max-h-full max-w-full" />
                                                ) : (
                                                    <img src={createFilePreview} alt="Pratinjau" className="max-h-full max-w-full object-contain" />
                                                )}
                                            </div>
                                        )}
                                    </div>
                                ) : (
                                    <div>
                                        <input
                                            type="text"
                                            value={createForm.data.file_path}
                                            onChange={(e) => createForm.setData('file_path', e.target.value)}
                                            className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white"
                                            placeholder="https://images.unsplash.com/... atau tautan penyimpanan"
                                        />
                                        <p className="text-[11px] text-slate-500 mt-1">Masukkan link foto atau video eksternal.</p>
                                    </div>
                                )}
                                {createForm.errors.berkas && (
                                    <p className="text-xs text-red-500 mt-1.5">{createForm.errors.berkas}</p>
                                )}
                                {createForm.errors.file_path && (
                                    <p className="text-xs text-red-500 mt-1.5">{createForm.errors.file_path}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Caption / Keterangan
                                </label>
                                <textarea
                                    value={createForm.data.caption}
                                    onChange={(e) => createForm.setData('caption', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Deskripsi singkat dokumentasi..."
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
                                    {createForm.processing ? 'Menyimpan...' : 'Unggah'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Edit Dokumentasi */}
            {showEditModal && editingItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Edit Dokumentasi</h3>
                                <p className="text-xs text-slate-400">Perbarui judul, tautan file, atau caption</p>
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
                                    Judul Dokumentasi <span className="text-red-500">*</span>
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
                                        Tipe Media <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={editForm.data.tipe}
                                        onChange={(e) => editForm.setData('tipe', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="foto">Foto</option>
                                        <option value="video">Video</option>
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
                                        <option value="">-- Tanpa Kegiatan Khusus --</option>
                                        {kegiatanList.map((k) => (
                                            <option key={k.id} value={k.id}>
                                                {k.nama_kegiatan}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Pilihan Sumber File Edit */}
                            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                                <div className="flex items-center justify-between mb-3">
                                    <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                        Berkas Dokumen
                                    </label>
                                    <div className="flex rounded-xl bg-slate-200/70 p-0.5 text-xs font-semibold">
                                        <button
                                            type="button"
                                            onClick={() => setEditMode('upload')}
                                            className={`px-3 py-1 rounded-lg transition-all ${
                                                editMode === 'upload' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                                            }`}
                                        >
                                            Ganti File Baru
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setEditMode('url')}
                                            className={`px-3 py-1 rounded-lg transition-all ${
                                                editMode === 'url' ? 'bg-white text-blue-700 shadow-sm' : 'text-slate-600'
                                            }`}
                                        >
                                            Ganti URL
                                        </button>
                                    </div>
                                </div>

                                {editMode === 'upload' ? (
                                    <div className="space-y-2">
                                        <input
                                            type="file"
                                            accept="image/*,video/*"
                                            onChange={handleEditFileChange}
                                            className="w-full text-xs text-slate-500 file:mr-4 file:py-2.5 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100 cursor-pointer"
                                        />
                                        <p className="text-[11px] text-slate-500">
                                            Pilih file baru jika ingin mengganti foto/video dokumentasi.
                                        </p>
                                        {editFilePreview ? (
                                            <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 aspect-video bg-black flex items-center justify-center">
                                                {editForm.data.tipe === 'video' ? (
                                                    <video src={editFilePreview} controls className="max-h-full max-w-full" />
                                                ) : (
                                                    <img src={editFilePreview} alt="Pratinjau" className="max-h-full max-w-full object-contain" />
                                                )}
                                            </div>
                                        ) : editForm.data.file_path ? (
                                            <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 aspect-video bg-black flex items-center justify-center">
                                                {editForm.data.tipe === 'video' ? (
                                                    <video src={editForm.data.file_path} controls className="max-h-full max-w-full" />
                                                ) : (
                                                    <img src={editForm.data.file_path} alt="File saat ini" className="max-h-full max-w-full object-contain" />
                                                )}
                                            </div>
                                        ) : null}
                                    </div>
                                ) : (
                                    <div>
                                        <input
                                            type="text"
                                            value={editForm.data.file_path}
                                            onChange={(e) => editForm.setData('file_path', e.target.value)}
                                            className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 bg-white"
                                            placeholder="https://images.unsplash.com/... atau tautan"
                                        />
                                    </div>
                                )}
                                {editForm.errors.berkas && (
                                    <p className="text-xs text-red-500 mt-1.5">{editForm.errors.berkas}</p>
                                )}
                                {editForm.errors.file_path && (
                                    <p className="text-xs text-red-500 mt-1.5">{editForm.errors.file_path}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Caption / Keterangan
                                </label>
                                <textarea
                                    value={editForm.data.caption}
                                    onChange={(e) => editForm.setData('caption', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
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
