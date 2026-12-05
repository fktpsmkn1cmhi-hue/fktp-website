import { useState } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

interface Kategori {
    id: number;
    nama: string;
}

interface Mentor {
    id: number;
    name: string;
}

interface KegiatanItem {
    id: number;
    nama_kegiatan: string;
    deskripsi: string;
    lokasi: string;
    tanggal_mulai: string;
    tanggal_selesai?: string | null;
    waktu_mulai?: string | null;
    waktu_selesai?: string | null;
    kuota_peserta?: number | null;
    status: string | { value: string };
    kategori_id?: number;
    mentor_id?: number | null;
    kategori?: Kategori;
    mentor?: Mentor;
    deleted_at?: string | null;
}

interface Props {
    kumpulRutinList: KegiatanItem[];
    semuaKegiatanMendatang: KegiatanItem[];
    stats: {
        total_pertemuan: number;
        pertemuan_selesai: number;
        jadwal_mendatang: number;
        rata_rata_kehadiran: string;
    };
    kategoriList: Kategori[];
    mentorList: Mentor[];
    canCreate: boolean;
    showTrash?: boolean;
    trashCount?: number;
}

export default function KumpulRutinIndex({
    kumpulRutinList = [],
    semuaKegiatanMendatang = [],
    stats,
    kategoriList = [],
    mentorList = [],
    canCreate = false,
    showTrash = false,
    trashCount = 0,
}: Props) {
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [editingItem, setEditingItem] = useState<KegiatanItem | null>(null);

    const createForm = useForm({
        nama_kegiatan: '',
        kategori_id: kategoriList[0]?.id ? String(kategoriList[0].id) : '1',
        mentor_id: '',
        deskripsi: '',
        lokasi: 'Lab Komputer & Workshop FKTP',
        tanggal_mulai: '',
        waktu_mulai: '15:30',
        waktu_selesai: '17:30',
        kuota_peserta: 40,
    });

    const editForm = useForm({
        nama_kegiatan: '',
        kategori_id: '',
        mentor_id: '',
        deskripsi: '',
        lokasi: '',
        tanggal_mulai: '',
        waktu_mulai: '',
        waktu_selesai: '',
        kuota_peserta: 40,
        status: 'direncanakan',
    });

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post(route('dashboard.kumpul-rutin.store'), {
            onSuccess: () => {
                setShowCreateModal(false);
                createForm.reset();
            },
        });
    };

    const handleOpenEdit = (item: KegiatanItem) => {
        setEditingItem(item);
        const st = typeof item.status === 'object' ? (item.status as any)?.value : item.status;
        editForm.setData({
            nama_kegiatan: item.nama_kegiatan,
            kategori_id: item.kategori_id ? String(item.kategori_id) : (kategoriList[0]?.id ? String(kategoriList[0].id) : '1'),
            mentor_id: item.mentor_id ? String(item.mentor_id) : '',
            deskripsi: item.deskripsi,
            lokasi: item.lokasi,
            tanggal_mulai: item.tanggal_mulai,
            waktu_mulai: item.waktu_mulai || '15:30',
            waktu_selesai: item.waktu_selesai || '17:30',
            kuota_peserta: item.kuota_peserta || 40,
            status: st || 'direncanakan',
        });
        setShowEditModal(true);
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem) return;

        editForm.post(route('dashboard.kumpul-rutin.update', editingItem.id), {
            onSuccess: () => {
                setShowEditModal(false);
                setEditingItem(null);
            },
        });
    };

    const handleDelete = (item: KegiatanItem) => {
        if (confirm(`Pindahkan jadwal "${item.nama_kegiatan}" ke Tong Sampah?`)) {
            router.delete(route('dashboard.kumpul-rutin.destroy', item.id));
        }
    };

    const handleRestore = (item: KegiatanItem) => {
        if (confirm(`Pulihkan jadwal "${item.nama_kegiatan}" dari tong sampah?`)) {
            router.post(route('dashboard.kumpul-rutin.restore', item.id));
        }
    };

    const handleForceDelete = (item: KegiatanItem) => {
        if (
            confirm(
                `PERINGATAN: Apakah Anda yakin ingin menghapus permanen "${item.nama_kegiatan}"?\nData tidak dapat dikembalikan!`
            )
        ) {
            router.delete(route('dashboard.kumpul-rutin.force-delete', item.id));
        }
    };

    const displayList = showTrash
        ? kumpulRutinList
        : kumpulRutinList.length > 0
        ? kumpulRutinList
        : semuaKegiatanMendatang;

    return (
        <DashboardLayout title="Kumpul Rutin & Jadwal Latihan">
            <Head title={`Kumpul Rutin ${showTrash ? '(Tong Sampah) ' : ''}- Dashboard FKTP`} />

            <div className="flex flex-col gap-6">
                {/* Header Section */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-2">
                            <span className="material-symbols-outlined text-[15px]">event</span>
                            <span>Agenda Rutin Ekstrakurikuler</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
                            Kumpul Rutin & Jadwal Pertemuan {showTrash && <span className="text-red-600">(Tong Sampah)</span>}
                        </h1>
                        <p className="text-sm sm:text-base text-slate-500 mt-1">
                            {showTrash
                                ? 'Daftar jadwal pertemuan yang berada di Tong Sampah.'
                                : 'Agenda kumpul mingguan, jadwal praktikum divisi, dan rekapitulasi kehadiran anggota.'}
                        </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
                        {/* Toggle Trash Button */}
                        <Link
                            href={route('dashboard.kumpul-rutin', showTrash ? {} : { trash: 1 })}
                            className={`inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl text-xs sm:text-sm font-semibold border transition-all ${
                                showTrash
                                    ? 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                            }`}
                        >
                            <span className="material-symbols-outlined text-[18px]">
                                {showTrash ? 'inventory_2' : 'delete'}
                            </span>
                            <span>{showTrash ? 'Kembali ke Jadwal Aktif' : `Tong Sampah (${trashCount})`}</span>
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
                                <span>Jadwalkan Kumpul Baru</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Stat Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#0054d6] flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">event_repeat</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Pertemuan</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.total_pertemuan} Sesi</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">task_alt</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Terlaksana</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.pertemuan_selesai} Sesi</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">schedule</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Jadwal Mendatang</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{stats.jadwal_mendatang} Agenda</div>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 shadow-sm border border-slate-100 flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-2xl">delete_sweep</span>
                        </div>
                        <div>
                            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Tong Sampah</div>
                            <div className="text-2xl font-black text-slate-800 mt-0.5">{trashCount} Jadwal</div>
                        </div>
                    </div>
                </div>

                {/* Grid List Pertemuan */}
                {displayList.length === 0 ? (
                    <div className="bg-white rounded-3xl p-12 text-center border border-slate-100 shadow-sm">
                        <div className="w-14 h-14 mx-auto rounded-3xl bg-slate-100 text-slate-400 flex items-center justify-center mb-3">
                            <span className="material-symbols-outlined text-3xl">event_busy</span>
                        </div>
                        <h3 className="text-base font-bold text-slate-700">
                            {showTrash ? 'Tong Sampah Jadwal Kosong' : 'Belum Ada Jadwal Kumpul'}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                            {showTrash
                                ? 'Tidak ada agenda pertemuan yang sedang dihapus.'
                                : 'Klik tombol Jadwalkan Kumpul Baru untuk membuat agenda kumpul rutin.'}
                        </p>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {displayList.map((item) => {
                            const statusStr =
                                typeof item.status === 'object' ? (item.status as any)?.value : item.status;
                            return (
                                <div
                                    key={item.id}
                                    className="bg-white rounded-3xl p-6 shadow-sm border border-slate-100 flex flex-col justify-between hover:shadow-md transition-all"
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2 mb-3">
                                            <span className="px-3 py-1 rounded-full text-xs font-semibold bg-blue-50 text-[#0054d6] border border-blue-200">
                                                {item.kategori?.nama || 'Kumpul Rutin'}
                                            </span>
                                            <span
                                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                                    showTrash
                                                        ? 'bg-red-100 text-red-700'
                                                        : statusStr === 'selesai'
                                                        ? 'bg-emerald-100 text-emerald-700'
                                                        : 'bg-amber-100 text-amber-700'
                                                }`}
                                            >
                                                {showTrash ? 'Dihapus' : statusStr === 'selesai' ? 'Selesai' : 'Mendatang'}
                                            </span>
                                        </div>

                                        <h3 className="text-lg font-bold text-slate-800 line-clamp-1">{item.nama_kegiatan}</h3>
                                        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                                            {item.deskripsi}
                                        </p>

                                        <div className="mt-4 space-y-2 text-xs text-slate-600 bg-slate-50 p-3.5 rounded-2xl">
                                            <div className="flex items-center gap-2">
                                                <span className="material-symbols-outlined text-[16px] text-blue-600">
                                                    calendar_today
                                                </span>
                                                <span className="font-semibold">{item.tanggal_mulai}</span>
                                                {item.waktu_mulai && (
                                                    <span className="text-slate-400">
                                                        ({item.waktu_mulai} - {item.waktu_selesai || 'Selesai'})
                                                    </span>
                                                )}
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <span className="material-symbols-outlined text-[16px] text-emerald-600">
                                                    location_on
                                                </span>
                                                <span>{item.lokasi}</span>
                                            </div>
                                            {item.mentor && (
                                                <div className="flex items-center gap-2">
                                                    <span className="material-symbols-outlined text-[16px] text-purple-600">
                                                        person
                                                    </span>
                                                    <span>Pembimbing: {item.mentor.name}</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2 text-xs">
                                        <span className="text-slate-400 font-medium">
                                            Kuota: {item.kuota_peserta || 50}
                                        </span>
                                        <div className="flex items-center gap-1.5">
                                            {showTrash ? (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleRestore(item)}
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold transition-colors"
                                                    >
                                                        <span className="material-symbols-outlined text-[15px]">restore_from_trash</span>
                                                        <span>Pulihkan</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleForceDelete(item)}
                                                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-semibold transition-colors"
                                                    >
                                                        <span className="material-symbols-outlined text-[15px]">delete_forever</span>
                                                        <span>Permanen</span>
                                                    </button>
                                                </>
                                            ) : (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            alert(
                                                                `Presensi Kumpul Rutin: ${item.nama_kegiatan}\nTanggal: ${item.tanggal_mulai}\nLokasi: ${item.lokasi}\nStatus: Presensi tercatat aktif!`
                                                            )
                                                        }
                                                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-[#0054d6] text-slate-700 font-semibold transition-colors"
                                                    >
                                                        <span className="material-symbols-outlined text-[15px]">how_to_reg</span>
                                                        <span>Presensi</span>
                                                    </button>
                                                    {canCreate && (
                                                        <>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleOpenEdit(item)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-[#0054d6] font-semibold transition-colors"
                                                                title="Edit Jadwal"
                                                            >
                                                                <span className="material-symbols-outlined text-[15px]">edit</span>
                                                                <span>Edit</span>
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => handleDelete(item)}
                                                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 font-semibold transition-colors"
                                                                title="Hapus ke Tong Sampah"
                                                            >
                                                                <span className="material-symbols-outlined text-[15px]">delete</span>
                                                                <span>Hapus</span>
                                                            </button>
                                                        </>
                                                    )}
                                                </>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>

            {/* Modal Tambah Jadwal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <h3 className="text-lg font-bold text-slate-800">Jadwalkan Kumpul Rutin Baru</h3>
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
                                    Nama Pertemuan / Topik <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.nama_kegiatan}
                                    onChange={(e) => createForm.setData('nama_kegiatan', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Contoh: Kumpul Rutin #13 - Pemrograman Sensor I2C"
                                    required
                                />
                                {createForm.errors.nama_kegiatan && (
                                    <p className="text-xs text-red-500 mt-1">{createForm.errors.nama_kegiatan}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Kategori <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={createForm.data.kategori_id}
                                        onChange={(e) => createForm.setData('kategori_id', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        {kategoriList.map((k) => (
                                            <option key={k.id} value={k.id}>
                                                {k.nama}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Mentor Pembimbing
                                    </label>
                                    <select
                                        value={createForm.data.mentor_id}
                                        onChange={(e) => createForm.setData('mentor_id', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="">-- Tanpa Mentor Khusus --</option>
                                        {mentorList.map((m) => (
                                            <option key={m.id} value={m.id}>
                                                {m.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Tanggal <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="date"
                                        value={createForm.data.tanggal_mulai}
                                        onChange={(e) => createForm.setData('tanggal_mulai', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Mulai <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="time"
                                        value={createForm.data.waktu_mulai}
                                        onChange={(e) => createForm.setData('waktu_mulai', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Selesai
                                    </label>
                                    <input
                                        type="time"
                                        value={createForm.data.waktu_selesai}
                                        onChange={(e) => createForm.setData('waktu_selesai', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Lokasi / Ruangan <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={createForm.data.lokasi}
                                    onChange={(e) => createForm.setData('lokasi', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Ruang Workshop / Lab Komputer"
                                    required
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Deskripsi Singkat Agenda <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={createForm.data.deskripsi}
                                    onChange={(e) => createForm.setData('deskripsi', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Penjelasan ringkas materi yang akan dipraktikkan..."
                                    required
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
                                    {createForm.processing ? 'Menyimpan...' : 'Jadwalkan Kumpul'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Edit Jadwal */}
            {showEditModal && editingItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-slate-100">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <h3 className="text-lg font-bold text-slate-800">Edit Jadwal Kumpul Rutin</h3>
                                <p className="text-xs text-slate-400">Perbarui tanggal, ruangan, pembimbing, atau status</p>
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
                                    Nama Pertemuan / Topik <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.nama_kegiatan}
                                    onChange={(e) => editForm.setData('nama_kegiatan', e.target.value)}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    required
                                />
                                {editForm.errors.nama_kegiatan && (
                                    <p className="text-xs text-red-500 mt-1">{editForm.errors.nama_kegiatan}</p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Kategori <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        value={editForm.data.kategori_id}
                                        onChange={(e) => editForm.setData('kategori_id', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    >
                                        {kategoriList.map((k) => (
                                            <option key={k.id} value={k.id}>
                                                {k.nama}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Mentor Pembimbing
                                    </label>
                                    <select
                                        value={editForm.data.mentor_id}
                                        onChange={(e) => editForm.setData('mentor_id', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="">-- Tanpa Mentor Khusus --</option>
                                        {mentorList.map((m) => (
                                            <option key={m.id} value={m.id}>
                                                {m.name}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="grid grid-cols-3 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Tanggal <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="date"
                                        value={editForm.data.tanggal_mulai}
                                        onChange={(e) => editForm.setData('tanggal_mulai', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Mulai <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="time"
                                        value={editForm.data.waktu_mulai}
                                        onChange={(e) => editForm.setData('waktu_mulai', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Selesai
                                    </label>
                                    <input
                                        type="time"
                                        value={editForm.data.waktu_selesai}
                                        onChange={(e) => editForm.setData('waktu_selesai', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Lokasi / Ruangan <span className="text-red-500">*</span>
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.data.lokasi}
                                        onChange={(e) => editForm.setData('lokasi', e.target.value)}
                                        className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                        Status Pertemuan
                                    </label>
                                    <select
                                        value={editForm.data.status}
                                        onChange={(e) => editForm.setData('status', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    >
                                        <option value="direncanakan">Direncanakan</option>
                                        <option value="berlangsung">Sedang Berlangsung</option>
                                        <option value="selesai">Selesai</option>
                                        <option value="dibatalkan">Dibatalkan</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-600 uppercase mb-1">
                                    Deskripsi Agenda <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    value={editForm.data.deskripsi}
                                    onChange={(e) => editForm.setData('deskripsi', e.target.value)}
                                    rows={3}
                                    className="w-full px-4 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                                    placeholder="Jelaskan agenda pembahasan atau materi yang akan dipraktikkan..."
                                    required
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
