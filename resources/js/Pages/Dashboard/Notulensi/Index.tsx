import { useState } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

interface NotulensiItem {
    id: number;
    judul: string;
    tipe_rapat: string;
    divisi?: string | null;
    tanggal_rapat: string;
    tempat: string;
    agenda: string;
    hasil_keputusan: string;
    peserta_hadir?: string | null;
    file_lampiran_url?: string | null;
    notulis_nama?: string;
    notulis?: {
        id: number;
        name: string;
    };
}

interface Props {
    notulensiList: NotulensiItem[];
    sampleNotulensi: NotulensiItem[];
    stats: {
        total: number;
        rapat_pleno: number;
        rapat_divisi: number;
        terbaru: string;
    };
    canCreate: boolean;
    showTrash?: boolean;
    trashCount?: number;
}

export default function NotulensiIndex({
    notulensiList = [],
    sampleNotulensi = [],
    stats,
    canCreate = false,
    showTrash = false,
    trashCount = 0,
}: Props) {
    const [activeFilter, setActiveFilter] = useState<'semua' | 'pleno' | 'divisi'>('semua');
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingItem, setEditingItem] = useState<NotulensiItem | null>(null);
    const [selectedDetail, setSelectedDetail] = useState<NotulensiItem | null>(null);

    const createForm = useForm({
        judul: '',
        tipe_rapat: 'Rapat Pleno',
        divisi: 'Seluruh Divisi',
        tanggal_rapat: '',
        tempat: 'Ruang Workshop FKTP',
        agenda: '',
        hasil_keputusan: '',
        peserta_hadir: '',
        file_lampiran_url: '',
    });

    const editForm = useForm({
        judul: '',
        tipe_rapat: '',
        divisi: '',
        tanggal_rapat: '',
        tempat: '',
        agenda: '',
        hasil_keputusan: '',
        peserta_hadir: '',
        file_lampiran_url: '',
    });

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post(route('dashboard.notulensi.store'), {
            onSuccess: () => {
                setShowCreateModal(false);
                createForm.reset();
            },
        });
    };

    const handleOpenEdit = (item: NotulensiItem) => {
        setEditingItem(item);
        editForm.setData({
            judul: item.judul,
            tipe_rapat: item.tipe_rapat,
            divisi: item.divisi || 'Seluruh Divisi',
            tanggal_rapat: item.tanggal_rapat,
            tempat: item.tempat,
            agenda: item.agenda,
            hasil_keputusan: item.hasil_keputusan,
            peserta_hadir: item.peserta_hadir || '',
            file_lampiran_url: item.file_lampiran_url || '',
        });
        setShowEditModal(true);
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem) return;

        editForm.post(route('dashboard.notulensi.update', editingItem.id), {
            onSuccess: () => {
                setShowEditModal(false);
                setEditingItem(null);
            },
        });
    };

    const handleDelete = (item: NotulensiItem) => {
        if (confirm(`Pindahkan notulensi "${item.judul}" ke Tong Sampah?`)) {
            router.delete(route('dashboard.notulensi.destroy', item.id));
        }
    };

    const handleRestore = (item: NotulensiItem) => {
        if (confirm(`Pulihkan notulensi "${item.judul}" dari tong sampah?`)) {
            router.post(route('dashboard.notulensi.restore', item.id));
        }
    };

    const handleForceDelete = (item: NotulensiItem) => {
        if (
            confirm(
                `PERINGATAN: Apakah Anda yakin ingin menghapus permanen "${item.judul}"?\nData tidak dapat dikembalikan!`
            )
        ) {
            router.delete(route('dashboard.notulensi.force-delete', item.id));
        }
    };

    const displayList = showTrash
        ? notulensiList
        : notulensiList.length > 0
        ? notulensiList
        : sampleNotulensi;

    const filteredList = displayList.filter((item) => {
        if (activeFilter === 'pleno') return item.tipe_rapat.toLowerCase().includes('pleno');
        if (activeFilter === 'divisi') return item.tipe_rapat.toLowerCase().includes('divisi');
        return true;
    });

    return (
        <DashboardLayout title="Notulensi Rapat & Evaluasi">
            <Head title="Notulensi Rapat - Dashboard FKTP" />

            <div className="flex flex-col gap-6">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-2">
                            <span className="material-symbols-outlined text-[15px]">assignment</span>
                            <span>Risalah & Notulensi Resmi</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
                            Notulensi Rapat & Keputusan {showTrash && <span className="text-red-600">(Tong Sampah)</span>}
                        </h1>
                        <p className="text-sm sm:text-base text-slate-500 mt-1">
                            {showTrash
                                ? 'Daftar arsip notulensi rapat yang berada di Tong Sampah.'
                                : 'Catatan resmi hasil pembahasan rapat pleno, evaluasi kegiatan, dan kesepakatan pengurus.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                        {/* Toggle Trash Button */}
                        <Link
                            href={route('dashboard.notulensi', showTrash ? {} : { trash: 1 })}
                            className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold border transition-all ${
                                showTrash
                                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {showTrash ? 'inventory_2' : 'delete'}
                            </span>
                            <span>{showTrash ? 'Kembali ke Notulensi Aktif' : `Tong Sampah (${trashCount})`}</span>
                        </Link>

                        {canCreate && !showTrash && (
                            <button
                                type="button"
                                onClick={() => setShowCreateModal(true)}
                                className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-[#0054d6] hover:bg-blue-700 text-white font-semibold text-sm shadow-md shadow-blue-500/20 transition-all active:scale-95"
                            >
                                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4" />
                                </svg>
                                <span>Buat Notulensi Baru</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0054d6] flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">history_edu</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Notulensi</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{displayList.length} Rapat</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">corporate_fare</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Rapat Pleno</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">
                                {displayList.filter((n) => n.tipe_rapat.toLowerCase().includes('pleno')).length} Sesi
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">groups</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Rapat Divisi</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">
                                {displayList.filter((n) => n.tipe_rapat.toLowerCase().includes('divisi')).length} Sesi
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">schedule</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Rapat Terakhir</div>
                            <div className="text-sm font-bold text-slate-800 mt-1">
                                {displayList[0]?.tanggal_rapat || '16 Sep 2026'}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Filter Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    {[
                        { id: 'semua', label: 'Semua Notulensi' },
                        { id: 'pleno', label: 'Rapat Pleno Organisasi' },
                        { id: 'divisi', label: 'Rapat Divisi Teknis' },
                    ].map((tab) => (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveFilter(tab.id as any)}
                            className={`px-5 py-2.5 rounded-full text-sm font-semibold transition-all shrink-0 ${
                                activeFilter === tab.id
                                    ? 'bg-[#0054d6] text-white shadow-md shadow-blue-500/20'
                                    : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>

                {/* Notulensi Cards */}
                {filteredList.length === 0 ? (
                    <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm">
                        <div className="w-14 h-14 mx-auto rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                            <span className="material-symbols-outlined text-3xl">
                                {showTrash ? 'auto_delete' : 'assignment_late'}
                            </span>
                        </div>
                        <h3 className="text-base font-bold text-slate-700">
                            {showTrash ? 'Tong sampah notulensi kosong' : 'Tidak Ada Notulensi Ditemukan'}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                            {showTrash
                                ? 'Tidak ada arsip notulensi rapat di tong sampah.'
                                : 'Belum ada data notulensi untuk kategori ini. Anda dapat menambahkan risalah baru.'}
                        </p>
                    </div>
                ) : (
                    <div className="flex flex-col gap-4">
                        {filteredList.map((item) => (
                            <div
                                key={item.id}
                                className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 hover:shadow-md transition-shadow flex flex-col md:flex-row md:items-start justify-between gap-6"
                            >
                                <div className="flex-1">
                                    <div className="flex flex-wrap items-center gap-2.5 mb-2.5">
                                        <span
                                            className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                                item.tipe_rapat.toLowerCase().includes('pleno')
                                                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                                    : 'bg-purple-50 text-purple-700 border border-purple-200'
                                            }`}
                                        >
                                            {item.tipe_rapat}
                                        </span>
                                        {item.divisi && (
                                            <span className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                                                {item.divisi}
                                            </span>
                                        )}
                                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${showTrash ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                                            {showTrash ? 'Di Tong Sampah' : 'Arsip Resmi'}
                                        </span>
                                    </div>

                                    <h3 className="text-lg font-bold text-slate-800">{item.judul}</h3>

                                    <div className="mt-3 flex flex-wrap items-center gap-y-2 gap-x-4 text-xs text-slate-500">
                                        <div className="flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-[16px] text-slate-400">calendar_month</span>
                                            <span>{item.tanggal_rapat}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-[16px] text-slate-400">pin_drop</span>
                                            <span>{item.tempat}</span>
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            <span className="material-symbols-outlined text-[16px] text-slate-400">person</span>
                                            <span>Notulis: {item.notulis?.name || item.notulis_nama || 'Sekretariat'}</span>
                                        </div>
                                    </div>

                                    <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-100">
                                        <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                            Poin Keputusan:
                                        </h4>
                                        <p className="text-sm text-slate-600 line-clamp-2 leading-relaxed whitespace-pre-line">
                                            {item.hasil_keputusan}
                                        </p>
                                    </div>
                                </div>

                                <div className="flex md:flex-col items-end justify-between md:justify-start gap-2 shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedDetail(item)}
                                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0054d6] text-xs font-semibold transition-colors"
                                    >
                                        <span className="material-symbols-outlined text-[16px]">visibility</span>
                                        <span>Lihat Detail</span>
                                    </button>

                                    {showTrash ? (
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => handleRestore(item)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold transition-colors"
                                                title="Pulihkan notulensi"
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
                                        </div>
                                    ) : (
                                        <div className="flex items-center gap-1.5">
                                            <button
                                                type="button"
                                                onClick={() => handleOpenEdit(item)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                                            >
                                                <span className="material-symbols-outlined text-[15px]">edit</span>
                                                <span>Edit</span>
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => handleDelete(item)}
                                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition-colors"
                                            >
                                                <span className="material-symbols-outlined text-[15px]">delete</span>
                                                <span>Hapus</span>
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Modal Detail Notulensi */}
            {selectedDetail && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700">
                                    {selectedDetail.tipe_rapat}
                                </span>
                                <h3 className="text-xl font-bold text-slate-800 mt-1">{selectedDetail.judul}</h3>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedDetail(null)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
                            >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                        </div>

                        <div className="mt-5 flex flex-col gap-4 text-sm">
                            <div className="grid grid-cols-2 gap-4 p-4 rounded-2xl bg-slate-50 text-xs text-slate-600">
                                <div>
                                    <span className="font-semibold text-slate-400 block">WAKTU & TEMPAT</span>
                                    <span className="font-bold text-slate-700 text-sm mt-0.5 block">{selectedDetail.tanggal_rapat}</span>
                                    <span>{selectedDetail.tempat}</span>
                                </div>
                                <div>
                                    <span className="font-semibold text-slate-400 block">DIVISI & NOTULIS</span>
                                    <span className="font-bold text-slate-700 text-sm mt-0.5 block">{selectedDetail.divisi || 'Seluruh Divisi'}</span>
                                    <span>Oleh: {selectedDetail.notulis?.name || selectedDetail.notulis_nama || 'Sekretariat'}</span>
                                </div>
                            </div>

                            <div>
                                <h4 className="font-bold text-slate-800 text-sm mb-1">Agenda Pembahasan:</h4>
                                <p className="text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50/50 p-3.5 rounded-2xl border border-slate-100">
                                    {selectedDetail.agenda}
                                </p>
                            </div>

                            <div>
                                <h4 className="font-bold text-slate-800 text-sm mb-1">Hasil Kesepakatan & Keputusan:</h4>
                                <p className="text-slate-600 leading-relaxed whitespace-pre-line bg-emerald-50/30 p-3.5 rounded-2xl border border-emerald-100">
                                    {selectedDetail.hasil_keputusan}
                                </p>
                            </div>

                            {selectedDetail.peserta_hadir && (
                                <div>
                                    <h4 className="font-bold text-slate-800 text-sm mb-1">Daftar Kehadiran:</h4>
                                    <p className="text-slate-600 text-xs leading-relaxed bg-slate-50 p-3 rounded-xl">
                                        {selectedDetail.peserta_hadir}
                                    </p>
                                </div>
                            )}

                            {selectedDetail.file_lampiran_url && (
                                <div className="pt-2">
                                    <a
                                        href={selectedDetail.file_lampiran_url}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 text-[#0054d6] font-semibold text-xs hover:bg-blue-100 transition-colors"
                                    >
                                        <span className="material-symbols-outlined text-[16px]">attachment</span>
                                        <span>Buka Dokumen / Berkas Lampiran</span>
                                    </a>
                                </div>
                            )}
                        </div>

                        <div className="mt-6 pt-4 border-t border-slate-100 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setSelectedDetail(null)}
                                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors"
                            >
                                Tutup
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Modal Tambah Notulensi */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <h3 className="text-lg font-bold text-slate-800">Buat Risalah Notulensi Baru</h3>
                            <button
                                type="button"
                                onClick={() => setShowCreateModal(false)}
                                className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
                            >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="mt-5 flex flex-col gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Judul Notulensi Rapat <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.judul}
                                    onChange={(e) => createForm.setData('judul', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Contoh: Rapat Koordinasi Persiapan Workshop Robotika"
                                    required
                                />
                                {createForm.errors.judul && (
                                    <p className="text-xs text-red-500 mt-1">{createForm.errors.judul}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Tipe Rapat <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={createForm.data.tipe_rapat}
                                        onChange={(e) => createForm.setData('tipe_rapat', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="Rapat Pleno">Rapat Pleno</option>
                                        <option value="Rapat Divisi">Rapat Divisi</option>
                                        <option value="Rapat Evaluasi">Rapat Evaluasi</option>
                                        <option value="Rapat Khusus">Rapat Khusus</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Divisi Terkait
                                    </label>
                                    <input
                                        type="text"
                                        value={createForm.data.divisi}
                                        onChange={(e) => createForm.setData('divisi', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        placeholder="Seluruh Divisi / IoT & Robotika"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Tanggal Rapat <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="date"
                                        value={createForm.data.tanggal_rapat}
                                        onChange={(e) => createForm.setData('tanggal_rapat', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Tempat <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={createForm.data.tempat}
                                        onChange={(e) => createForm.setData('tempat', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        placeholder="Ruang Workshop FKTP"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Agenda Bahasan <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={createForm.data.agenda}
                                    onChange={(e) => createForm.setData('agenda', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Rincian poin-poin agenda yang dibahas..."
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Hasil & Keputusan Rapat <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={createForm.data.hasil_keputusan}
                                    onChange={(e) => createForm.setData('hasil_keputusan', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Kesepakatan, tugas penanggung jawab, dan tindak lanjut..."
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Peserta Hadir (Opsional)
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.peserta_hadir}
                                    onChange={(e) => createForm.setData('peserta_hadir', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Contoh: 15 Pengurus, Pembina, Mentor"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Tautan Berkas Lampiran (Opsional)
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.file_lampiran_url}
                                    onChange={(e) => createForm.setData('file_lampiran_url', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="https://drive.google.com/..."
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
                                    {createForm.processing ? 'Menyimpan...' : 'Simpan Notulensi'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Edit Notulensi */}
            {showEditModal && editingItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Edit Notulensi Rapat</h3>
                                <p className="text-xs text-slate-400">Perbarui agenda, tempat, atau hasil keputusan</p>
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
                                    Judul Notulensi Rapat <span className="text-red-500">*</span>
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
                                        Tipe Rapat <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={editForm.data.tipe_rapat}
                                        onChange={(e) => editForm.setData('tipe_rapat', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        <option value="Rapat Pleno">Rapat Pleno</option>
                                        <option value="Rapat Divisi">Rapat Divisi</option>
                                        <option value="Rapat Evaluasi">Rapat Evaluasi</option>
                                        <option value="Rapat Khusus">Rapat Khusus</option>
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Divisi Terkait
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.data.divisi}
                                        onChange={(e) => editForm.setData('divisi', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Tanggal Rapat <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="date"
                                        value={editForm.data.tanggal_rapat}
                                        onChange={(e) => editForm.setData('tanggal_rapat', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Tempat <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.data.tempat}
                                        onChange={(e) => editForm.setData('tempat', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Agenda Bahasan <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={editForm.data.agenda}
                                    onChange={(e) => editForm.setData('agenda', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Hasil & Keputusan Rapat <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={editForm.data.hasil_keputusan}
                                    onChange={(e) => editForm.setData('hasil_keputusan', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Peserta Hadir (Opsional)
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.peserta_hadir}
                                    onChange={(e) => editForm.setData('peserta_hadir', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Tautan Berkas Lampiran (Opsional)
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.file_lampiran_url}
                                    onChange={(e) => editForm.setData('file_lampiran_url', e.target.value)}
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
