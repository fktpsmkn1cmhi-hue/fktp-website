import { useState } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

interface Kegiatan {
    id: number;
    nama_kegiatan: string;
}

interface LaporanItem {
    id: number;
    nama_kegiatan?: string | null;
    kegiatan_id?: number | null;
    mentor_id: number;
    ringkasan_pelaksanaan: string;
    kendala: string | null;
    rekomendasi: string | null;
    total_hadir: number;
    file_laporan_url: string | null;
    created_at: string;
    deleted_at?: string | null;
    kegiatan?: Kegiatan;
    mentor?: {
        id: number;
        name: string;
    };
}

interface DokumenLaporan {
    id: number;
    judul: string;
    tipe: string;
    pengunggah: string;
    divisi: string;
    tanggal: string;
    status: string;
    file_url: string;
    ukuran: string;
}

interface Props {
    laporanList: LaporanItem[];
    dokumenLaporan: DokumenLaporan[];
    kegiatanList: Kegiatan[];
    canUpload: boolean;
    userRole?: string;
    userJabatan?: string | null;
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
        label: 'Dokumen',
        icon: 'attachment',
        badgeClass: 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100',
    };
}

export default function LaporanIndex({
    laporanList = [],
    dokumenLaporan = [],
    kegiatanList = [],
    canUpload = false,
    userRole,
    userJabatan,
    showTrash = false,
    trashCount = 0,
}: Props) {
    const [activeTab, setActiveTab] = useState<'semua' | 'proposal' | 'keuangan'>('semua');
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingItem, setEditingItem] = useState<LaporanItem | null>(null);

    const createForm = useForm<{
        nama_kegiatan: string;
        kegiatan_id: string;
        ringkasan_pelaksanaan: string;
        kendala: string;
        rekomendasi: string;
        total_hadir: number;
        berkas: File | null;
        file_laporan_url: string;
    }>({
        nama_kegiatan: '',
        kegiatan_id: '',
        ringkasan_pelaksanaan: '',
        kendala: '',
        rekomendasi: '',
        total_hadir: 0,
        berkas: null,
        file_laporan_url: '',
    });

    const editForm = useForm<{
        nama_kegiatan: string;
        kegiatan_id: string;
        ringkasan_pelaksanaan: string;
        kendala: string;
        rekomendasi: string;
        total_hadir: number;
        berkas: File | null;
        file_laporan_url: string;
    }>({
        nama_kegiatan: '',
        kegiatan_id: '',
        ringkasan_pelaksanaan: '',
        kendala: '',
        rekomendasi: '',
        total_hadir: 0,
        berkas: null,
        file_laporan_url: '',
    });

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post(route('dashboard.laporan.store'), {
            forceFormData: true,
            onSuccess: () => {
                setShowUploadModal(false);
                createForm.reset();
            },
        });
    };

    const handleOpenEdit = (item: LaporanItem) => {
        setEditingItem(item);
        editForm.setData({
            nama_kegiatan: item.nama_kegiatan || item.kegiatan?.nama_kegiatan || '',
            kegiatan_id: item.kegiatan_id ? String(item.kegiatan_id) : '',
            ringkasan_pelaksanaan: item.ringkasan_pelaksanaan,
            kendala: item.kendala || '',
            rekomendasi: item.rekomendasi || '',
            total_hadir: item.total_hadir,
            berkas: null,
            file_laporan_url: item.file_laporan_url || '',
        });
        setShowEditModal(true);
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem) return;

        editForm.post(route('dashboard.laporan.update', editingItem.id), {
            forceFormData: true,
            onSuccess: () => {
                setShowEditModal(false);
                setEditingItem(null);
            },
        });
    };

    const handleDelete = (item: LaporanItem) => {
        const title = item.nama_kegiatan || item.kegiatan?.nama_kegiatan || `Laporan #${item.id}`;
        if (confirm(`Pindahkan laporan "${title}" ke Tong Sampah?`)) {
            router.delete(route('dashboard.laporan.destroy', item.id));
        }
    };

    const handleRestore = (item: LaporanItem) => {
        const title = item.nama_kegiatan || item.kegiatan?.nama_kegiatan || `Laporan #${item.id}`;
        if (confirm(`Pulihkan laporan "${title}" dari tong sampah?`)) {
            router.post(route('dashboard.laporan.restore', item.id));
        }
    };

    const handleForceDelete = (item: LaporanItem) => {
        const title = item.nama_kegiatan || item.kegiatan?.nama_kegiatan || `Laporan #${item.id}`;
        if (
            confirm(
                `PERINGATAN: Apakah Anda yakin ingin menghapus permanen "${title}"?\nData tidak dapat dikembalikan!`
            )
        ) {
            router.delete(route('dashboard.laporan.force-delete', item.id));
        }
    };

    const filteredDokumen = showTrash
        ? []
        : dokumenLaporan.filter((item) => {
              if (activeTab === 'proposal') {
                  return item.tipe.toLowerCase().includes('proposal') || item.judul.toLowerCase().includes('proposal');
              }
              if (activeTab === 'keuangan') {
                  return item.tipe.toLowerCase().includes('keuangan') || item.judul.toLowerCase().includes('keuangan');
              }
              return true;
          });

    return (
        <DashboardLayout title="Laporan & Dokumen">
            <Head title="Laporan & Proposal - Dashboard FKTP" />

            <div className="flex flex-col gap-6">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-2">
                            <span className="material-symbols-outlined text-[15px]">description</span>
                            <span>Dokumen & Arsip Administrasi</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
                            Laporan & Proposal Kegiatan {showTrash && <span className="text-red-600">(Tong Sampah)</span>}
                        </h1>
                        <p className="text-sm sm:text-base text-slate-500 mt-1">
                            {showTrash
                                ? 'Daftar laporan kegiatan yang sedang berada di Tong Sampah. Anda dapat memulihkan atau menghapus permanen.'
                                : 'Kelola arsip proposal, laporan pertanggungjawaban (LPJ), dan laporan keuangan internal FKTP.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                        {/* Download Rekap PDF Button */}
                        <a
                            href={route('dashboard.laporan.export-pdf')}
                            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-semibold text-xs sm:text-sm transition-all shadow-sm"
                            title="Unduh rekap ringkasan laporan kegiatan dalam format PDF (.pdf)"
                        >
                            <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
                            <span>Unduh Rekap PDF</span>
                        </a>

                        {/* Toggle Trash Button */}
                        <Link
                            href={route('dashboard.laporan', showTrash ? {} : { trash: 1 })}
                            className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold border transition-all ${
                                showTrash
                                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {showTrash ? 'inventory_2' : 'delete'}
                            </span>
                            <span>{showTrash ? 'Kembali ke Laporan Aktif' : `Baru Dihapus (${trashCount})`}</span>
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
                                <span>Unggah Laporan</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0054d6] flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">folder_open</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Laporan</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{laporanList.length} Berkas</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">verified</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Laporan Pelaksanaan</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{laporanList.length} Kegiatan</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">groups</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Kehadiran Rata-rata</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">
                                {laporanList.length > 0
                                    ? Math.round(laporanList.reduce((acc, curr) => acc + curr.total_hadir, 0) / laporanList.length)
                                    : 0}{' '}
                                Peserta
                            </div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">archive</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Dokumen Arsip</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{dokumenLaporan.length} File</div>
                        </div>
                    </div>
                </div>

                {/* Filter Tabs (only on active mode) */}
                {!showTrash && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-2">
                        {[
                            { id: 'semua', label: 'Semua Berkas' },
                            { id: 'proposal', label: 'Proposal Kegiatan' },
                            { id: 'keuangan', label: 'Laporan Keuangan' },
                        ].map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`px-4 py-2 rounded-2xl text-xs sm:text-sm font-semibold whitespace-nowrap transition-all ${
                                    activeTab === tab.id
                                        ? 'bg-[#0054d6] text-white shadow-sm'
                                        : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-100'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>
                )}

                {/* Table Laporan Pelaksanaan dari Database */}
                <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                    <div className="flex items-center justify-between mb-4">
                        <h2 className="text-lg font-bold text-slate-800">
                            {showTrash ? 'Data Laporan di Baru Dihapus' : 'Laporan Kegiatan FKTP'}
                        </h2>
                        <span className="text-xs text-slate-400 font-medium">
                            Menampilkan {laporanList.length} data
                        </span>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-100 text-slate-400 text-xs uppercase font-semibold">
                                    <th className="py-3 pl-2">No</th>
                                    <th className="py-3">Kegiatan / Topik</th>
                                    <th className="py-3">Kategori</th>
                                    <th className="py-3">Berkas Dokumen</th>
                                    <th className="py-3">Pelapor / Mentor</th>
                                    <th className="py-3">Tanggal Unggah</th>
                                    <th className="py-3">Status</th>
                                    <th className="py-3 pr-2 text-right">Aksi</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {laporanList.length === 0 ? (
                                    <tr>
                                        <td colSpan={8} className="py-12 text-center text-slate-400">
                                            <div className="flex flex-col items-center justify-center gap-3">
                                                <div className="w-14 h-14 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center">
                                                    <span className="material-symbols-outlined text-3xl">
                                                        {showTrash ? 'auto_delete' : 'folder_off'}
                                                    </span>
                                                </div>
                                                <div className="max-w-md">
                                                    <p className="font-semibold text-slate-700 text-base">
                                                        {showTrash
                                                            ? 'Tong sampah laporan kosong.'
                                                            : 'Belum ada laporan pelaksanaan kegiatan.'}
                                                    </p>
                                                    <p className="text-xs text-slate-500 mt-1">
                                                        {showTrash
                                                            ? 'Laporan yang dihapus akan muncul di sini dan dapat dipulihkan kapan saja.'
                                                            : 'Laporan kegiatan yang diunggah oleh pengurus akan tercatat di sini.'}
                                                    </p>
                                                </div>
                                                {!showTrash && canUpload && (
                                                    <div className="flex items-center gap-2.5 mt-2">
                                                        <button
                                                            type="button"
                                                            onClick={() => setShowUploadModal(true)}
                                                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0054d6] hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-all"
                                                        >
                                                            <span className="material-symbols-outlined text-[16px]">upload_file</span>
                                                            <span>Unggah Laporan</span>
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ) : (
                                    laporanList.map((item, idx) => (
                                        <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                                            <td className="py-4 pl-2 font-medium text-slate-400">{idx + 1}</td>
                                            <td className="py-4 font-semibold text-slate-800">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-9 h-9 rounded-xl bg-blue-50 text-[#0054d6] flex items-center justify-center shrink-0">
                                                        <span className="material-symbols-outlined text-lg">event_available</span>
                                                    </div>
                                                    <div>
                                                        <div className="font-bold text-slate-800">
                                                            {item.nama_kegiatan || item.kegiatan?.nama_kegiatan || `Laporan #${item.id}`}
                                                        </div>
                                                        <div className="text-xs text-slate-400 line-clamp-1 max-w-xs">
                                                            {item.ringkasan_pelaksanaan}
                                                        </div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="py-4">
                                                <span className="px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-semibold">
                                                    Laporan Pelaksanaan
                                                </span>
                                            </td>
                                            <td className="py-4">
                                                {item.file_laporan_url ? (
                                                    (() => {
                                                        const info = getFileInfo(item.file_laporan_url);
                                                        return (
                                                            <a
                                                                href={item.file_laporan_url}
                                                                target="_blank"
                                                                rel="noreferrer"
                                                                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-semibold border transition-all ${info?.badgeClass}`}
                                                                title="Buka / Unduh Berkas"
                                                            >
                                                                <span className="material-symbols-outlined text-[15px]">{info?.icon}</span>
                                                                <span>{info?.label}</span>
                                                            </a>
                                                        );
                                                    })()
                                                ) : (
                                                    <span className="text-xs text-slate-400 italic">Tanpa berkas</span>
                                                )}
                                            </td>
                                            <td className="py-4">
                                                <div className="text-slate-800 font-medium">
                                                    {item.mentor?.name || 'Mentor / Pembina'}
                                                </div>
                                                <div className="text-xs text-slate-400">Total Hadir: {item.total_hadir} Siswa</div>
                                            </td>
                                            <td className="py-4 text-slate-500 whitespace-nowrap">
                                                {new Date(item.created_at).toLocaleDateString('id-ID', {
                                                    day: 'numeric',
                                                    month: 'short',
                                                    year: 'numeric',
                                                })}
                                            </td>
                                            <td className="py-4">
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${showTrash ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                                                    {showTrash ? 'Di Tong Sampah' : 'Tersimpan'}
                                                </span>
                                            </td>
                                            <td className="py-4 pr-2 text-right whitespace-nowrap">
                                                {showTrash ? (
                                                    <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
                                                        <button
                                                            type="button"
                                                            onClick={() => handleRestore(item)}
                                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[11px] font-semibold transition-colors"
                                                            title="Pulihkan data"
                                                        >
                                                            <span className="material-symbols-outlined text-[14px]">restore_from_trash</span>
                                                            <span>Pulihkan</span>
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleForceDelete(item)}
                                                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-[11px] font-semibold transition-colors"
                                                            title="Hapus permanen"
                                                        >
                                                            <span className="material-symbols-outlined text-[14px]">delete_forever</span>
                                                            <span>Hapus</span>
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="inline-flex items-center gap-1.5">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                alert(
                                                                    'Detail Laporan:\n\n' +
                                                                        item.ringkasan_pelaksanaan +
                                                                        (item.kendala ? '\n\nKendala: ' + item.kendala : '') +
                                                                        (item.rekomendasi ? '\n\nRekomendasi: ' + item.rekomendasi : '') +
                                                                        (item.file_laporan_url ? '\n\nBerkas Dokumen: ' + item.file_laporan_url : '')
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                                                        >
                                                            <span className="material-symbols-outlined text-[16px]">visibility</span>
                                                            <span>Lihat</span>
                                                        </button>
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
                                                    </div>
                                                )}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                {/* Arsip Dokumen Pendukung (Non-Trash Mode) */}
                {!showTrash && filteredDokumen.length > 0 && (
                    <div className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                        <h2 className="text-lg font-bold text-slate-800 mb-4">Dokumen Pendukung Administrasi</h2>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {filteredDokumen.map((doc) => (
                                <div key={doc.id} className="p-4 rounded-2xl border border-slate-100 hover:border-blue-200 transition-all">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#0054d6] flex items-center justify-center shrink-0">
                                            <span className="material-symbols-outlined text-xl">description</span>
                                        </div>
                                        <div className="flex-1 min-w-0">
                                            <h4 className="font-bold text-slate-800 text-sm truncate">{doc.judul}</h4>
                                            <p className="text-xs text-slate-400 mt-0.5">{doc.tipe} • {doc.ukuran}</p>
                                        </div>
                                    </div>
                                    <div className="mt-4 pt-3 border-t border-slate-50 flex items-center justify-between text-xs text-slate-500">
                                        <span className="font-semibold text-slate-600">{doc.divisi}</span>
                                        <a
                                            href={doc.file_url}
                                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold transition-all shadow-sm"
                                            title="Unduh berkas"
                                        >
                                            <span className="material-symbols-outlined text-[15px]">download</span>
                                            <span>Unduh Berkas</span>
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>

            {/* Modal Upload Laporan */}
            {showUploadModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Unggah Laporan Kegiatan</h3>
                                <p className="text-xs text-slate-400">Kirim laporan pertanggungjawaban kegiatan resmi</p>
                            </div>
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
                                    Nama Kegiatan <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.nama_kegiatan}
                                    onChange={(e) => createForm.setData('nama_kegiatan', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Contoh: Kumpul Rutin #12 Robotika"
                                    required
                                />
                                {createForm.errors.nama_kegiatan && (
                                    <p className="text-xs text-red-500 mt-1">{createForm.errors.nama_kegiatan}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Ringkasan Pelaksanaan <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={createForm.data.ringkasan_pelaksanaan}
                                    onChange={(e) => createForm.setData('ringkasan_pelaksanaan', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Jelaskan jalannya kegiatan secara garis besar..."
                                    required
                                />
                                {createForm.errors.ringkasan_pelaksanaan && (
                                    <p className="text-xs text-red-500 mt-1">{createForm.errors.ringkasan_pelaksanaan}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Total Hadir (Orang)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={createForm.data.total_hadir}
                                        onChange={(e) => createForm.setData('total_hadir', parseInt(e.target.value) || 0)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Kendala
                                    </label>
                                    <input
                                        type="text"
                                        value={createForm.data.kendala}
                                        onChange={(e) => createForm.setData('kendala', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        placeholder="Contoh: Sensor rusak"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Rekomendasi Kegiatan Berikutnya
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.rekomendasi}
                                    onChange={(e) => createForm.setData('rekomendasi', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Contoh: Tambah kuota komponen"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Unggah Berkas Dokumen (Word Docs, Excel, PDF)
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
                                    {createForm.processing ? 'Menyimpan...' : 'Simpan Laporan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Edit Laporan */}
            {showEditModal && editingItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Edit Laporan Pelaksanaan</h3>
                                <p className="text-xs text-slate-400">Ubah ringkasan, kendala, atau kehadiran kegiatan</p>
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
                                    Nama Kegiatan <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.nama_kegiatan}
                                    onChange={(e) => editForm.setData('nama_kegiatan', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Contoh: Kumpul Rutin #12 Robotika"
                                    required
                                />
                                {editForm.errors.nama_kegiatan && (
                                    <p className="text-xs text-red-500 mt-1">{editForm.errors.nama_kegiatan}</p>
                                )}
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Ringkasan Pelaksanaan <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={editForm.data.ringkasan_pelaksanaan}
                                    onChange={(e) => editForm.setData('ringkasan_pelaksanaan', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                                {editForm.errors.ringkasan_pelaksanaan && (
                                    <p className="text-xs text-red-500 mt-1">{editForm.errors.ringkasan_pelaksanaan}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Total Hadir (Orang)
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        value={editForm.data.total_hadir}
                                        onChange={(e) => editForm.setData('total_hadir', parseInt(e.target.value) || 0)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Kendala
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.data.kendala}
                                        onChange={(e) => editForm.setData('kendala', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Rekomendasi Kegiatan Berikutnya
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.rekomendasi}
                                    onChange={(e) => editForm.setData('rekomendasi', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Berkas Dokumen Laporan (Word Docs, Excel, PDF)
                                </label>
                                <div className="p-3.5 rounded-2xl border border-dashed border-slate-200 bg-slate-50/70">
                                    {editingItem.file_laporan_url && (
                                        <div className="mb-2 pb-2 border-b border-slate-200 flex items-center justify-between">
                                            <div className="flex items-center gap-1.5 text-xs text-slate-600 truncate">
                                                <span className="material-symbols-outlined text-[16px] text-blue-600">attachment</span>
                                                <span className="truncate">Berkas lampiran aktif:</span>
                                            </div>
                                            <a
                                                href={editingItem.file_laporan_url}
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
                                    {editForm.processing ? 'Menyimpan Perubahan...' : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
