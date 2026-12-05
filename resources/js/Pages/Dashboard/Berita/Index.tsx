import { useState, useRef } from 'react';
import { Head, Link, useForm, router } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

interface KategoriBerita {
    id: number;
    nama: string;
    slug: string;
}

interface UserSummary {
    id: number;
    name: string;
}

interface BeritaItem {
    id: number;
    penulis_id: number;
    kategori_id: number;
    judul: string;
    slug: string;
    ringkasan: string;
    konten: string;
    gambar_utama: string;
    caption_gambar: string | null;
    estimasi_baca: string;
    jumlah_pembaca: number;
    is_featured: boolean;
    is_published: boolean;
    target_audiens?: string;
    published_at: string | null;
    created_at: string;
    tipe_prestasi?: 'piala' | 'medali' | 'sertifikat' | string | null;
    rincian_prestasi?: string | null;
    hashtags?: string | null;
    kategori?: KategoriBerita;
    penulis?: UserSummary;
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
    beritaList: PaginatedData<BeritaItem>;
    kategoriList: KategoriBerita[];
    stats: {
        total: number;
        published: number;
        draft: number;
        internal?: number;
        total_pembaca: number;
    };
    canCreate: boolean;
    statusFilter?: string;
    targetAudiensOptions?: Record<string, string>;
}

const DEFAULT_AUDIENS_OPTIONS: Record<string, string> = {
    publik: 'Publik (Website Umum)',
    internal_semua: 'Internal: Anggota, Pengurus & Mentor',
    pengurus: 'Internal: Pengurus Saja',
    anggota_pengurus: 'Internal: Anggota & Pengurus Saja',
    pengurus_mentor: 'Internal: Pengurus & Mentor Saja',
};

export default function BeritaIndex({
    beritaList,
    kategoriList = [],
    stats,
    canCreate = false,
    statusFilter = 'semua',
    targetAudiensOptions = DEFAULT_AUDIENS_OPTIONS,
}: Props) {
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [showImportModal, setShowImportModal] = useState(false);
    const [editingItem, setEditingItem] = useState<BeritaItem | null>(null);

    // Create Form State
    const [createImageMode, setCreateImageMode] = useState<'upload' | 'url'>('upload');
    const [createPreviewUrl, setCreatePreviewUrl] = useState<string | null>(null);
    const createFileRef = useRef<HTMLInputElement>(null);

    const createForm = useForm<{
        judul: string;
        kategori_id: string;
        ringkasan: string;
        konten: string;
        gambar_file: File | null;
        gambar_url: string;
        caption_gambar: string;
        is_published: boolean;
        is_featured: boolean;
        target_audiens: string;
        rincian_prestasi: string;
        hashtags: string;
    }>({
        judul: '',
        kategori_id: kategoriList[0]?.id ? String(kategoriList[0].id) : '',
        ringkasan: '',
        konten: '',
        gambar_file: null,
        gambar_url: '',
        caption_gambar: '',
        is_published: true,
        is_featured: false,
        target_audiens: Object.keys(targetAudiensOptions)[0] || 'publik',
        rincian_prestasi: '',
        hashtags: '',
    });

    // Edit Form State
    const [editImageMode, setEditImageMode] = useState<'upload' | 'url'>('url');
    const [editPreviewUrl, setEditPreviewUrl] = useState<string | null>(null);
    const editFileRef = useRef<HTMLInputElement>(null);

    const editForm = useForm<{
        judul: string;
        kategori_id: string;
        ringkasan: string;
        konten: string;
        gambar_file: File | null;
        gambar_url: string;
        caption_gambar: string;
        is_published: boolean;
        is_featured: boolean;
        target_audiens: string;
        rincian_prestasi: string;
        hashtags: string;
    }>({
        judul: '',
        kategori_id: '',
        ringkasan: '',
        konten: '',
        gambar_file: null,
        gambar_url: '',
        caption_gambar: '',
        is_published: true,
        is_featured: false,
        target_audiens: Object.keys(targetAudiensOptions)[0] || 'publik',
        rincian_prestasi: '',
        hashtags: '',
    });

    // Import Form State
    const importFileRef = useRef<HTMLInputElement>(null);
    const importForm = useForm<{
        file: File | null;
    }>({
        file: null,
    });

    // Handlers
    const handleCreateFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        createForm.setData('gambar_file', file);
        if (file) {
            setCreatePreviewUrl(URL.createObjectURL(file));
        } else {
            setCreatePreviewUrl(null);
        }
    };

    const handleCreateSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        createForm.post(route('dashboard.berita.store'), {
            onSuccess: () => {
                setShowCreateModal(false);
                createForm.reset();
                setCreatePreviewUrl(null);
                if (createFileRef.current) createFileRef.current.value = '';
            },
        });
    };

    const handleOpenEdit = (item: BeritaItem) => {
        setEditingItem(item);
        editForm.setData({
            judul: item.judul,
            kategori_id: String(item.kategori_id),
            ringkasan: item.ringkasan,
            konten: item.konten,
            gambar_file: null,
            gambar_url: item.gambar_utama || '',
            caption_gambar: item.caption_gambar || '',
            is_published: item.is_published,
            is_featured: item.is_featured,
            target_audiens: item.target_audiens || 'publik',
            rincian_prestasi: item.rincian_prestasi || '',
            hashtags: item.hashtags || '',
        });
        setEditPreviewUrl(item.gambar_utama || null);
        setEditImageMode('url');
        setShowEditModal(true);
    };

    const handleEditFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        editForm.setData('gambar_file', file);
        if (file) {
            setEditPreviewUrl(URL.createObjectURL(file));
        } else {
            setEditPreviewUrl(editingItem?.gambar_utama || null);
        }
    };

    const handleEditSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!editingItem) return;
        editForm.post(route('dashboard.berita.update', editingItem.id), {
            onSuccess: () => {
                setShowEditModal(false);
                setEditingItem(null);
                editForm.reset();
                setEditPreviewUrl(null);
                if (editFileRef.current) editFileRef.current.value = '';
            },
        });
    };

    const handleImportSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        importForm.post(route('dashboard.berita.import'), {
            onSuccess: () => {
                setShowImportModal(false);
                importForm.reset();
                if (importFileRef.current) importFileRef.current.value = '';
            },
        });
    };

    const handleDelete = (id: number, title: string) => {
        if (confirm(`Apakah Anda yakin ingin menghapus berita "${title}"?`)) {
            router.delete(route('dashboard.berita.destroy', id));
        }
    };

    const items = beritaList?.data || [];

    return (
        <DashboardLayout title="Pengumuman & Berita">
            <Head title="Kelola Pengumuman & Berita - Dashboard FKTP" />

            <div className="flex flex-col gap-6">
                {/* Header Section */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white rounded-3xl p-6 shadow-sm border border-slate-100">
                    <div>
                        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-2">
                            <span className="material-symbols-outlined text-[15px]">newspaper</span>
                            <span>Publikasi & Kabar FKTP</span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-slate-800 tracking-tight">
                            Kelola Pengumuman & Berita
                        </h1>
                        <p className="text-sm sm:text-base text-slate-500 mt-1">
                            Tulis, edit, impor file Word (.docx), dan publikasikan berita, prestasi, atau pengumuman FKTP.
                        </p>
                    </div>

                    {/* Action Bar */}
                    <div className="flex flex-wrap items-center gap-2.5">
                        <a
                            href={route('dashboard.berita.export')}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs sm:text-sm transition-all"
                            title="Unduh seluruh data berita ke file CSV/Excel"
                        >
                            <span className="material-symbols-outlined text-[18px] text-emerald-600">file_download</span>
                            <span>Ekspor Data</span>
                        </a>

                        {canCreate && (
                            <>
                                <a
                                    href={route('dashboard.berita.export-docx')}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-semibold text-xs sm:text-sm border border-blue-200 transition-all cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-[18px]">description</span>
                                    <span>Ekspor Docs</span>
                                </a>

                                <a
                                    href={route('dashboard.berita.export-pdf')}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-rose-50 hover:bg-rose-100 text-rose-700 font-semibold text-xs sm:text-sm border border-rose-200 transition-all cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-[18px]">picture_as_pdf</span>
                                    <span>Ekspor PDF</span>
                                </a>

                                <button
                                    type="button"
                                    onClick={() => {
                                        importForm.reset();
                                        if (importFileRef.current) importFileRef.current.value = '';
                                        setShowImportModal(true);
                                    }}
                                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-2xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs sm:text-sm border border-emerald-200 transition-all cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-[18px]">upload_file</span>
                                    <span>Impor Berita (.docx)</span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => {
                                        createForm.reset();
                                        if (kategoriList.length > 0) {
                                            createForm.setData('kategori_id', String(kategoriList[0].id));
                                        }
                                        setShowCreateModal(true);
                                    }}
                                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs sm:text-sm shadow-lg shadow-blue-500/25 transition-all cursor-pointer"
                                >
                                    <span className="material-symbols-outlined text-[19px]">add_circle</span>
                                    <span>Tulis Berita Baru</span>
                                </button>
                            </>
                        )}
                    </div>
                </div>

                {/* Quick Stats Grid */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[24px]">article</span>
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Berita</p>
                            <p className="text-2xl font-bold text-slate-800 mt-0.5">{stats.total}</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[24px]">check_circle</span>
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Sudah Diterbitkan</p>
                            <p className="text-2xl font-bold text-emerald-600 mt-0.5">{stats.published}</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[24px]">edit_document</span>
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Draft / Konsep</p>
                            <p className="text-2xl font-bold text-amber-600 mt-0.5">{stats.draft}</p>
                        </div>
                    </div>

                    <div className="bg-white rounded-3xl p-5 border border-slate-100 shadow-sm flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                            <span className="material-symbols-outlined text-[24px]">visibility</span>
                        </div>
                        <div>
                            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Pembaca</p>
                            <p className="text-2xl font-bold text-slate-800 mt-0.5">{stats.total_pembaca.toLocaleString('id-ID')}</p>
                        </div>
                    </div>
                </div>

                {/* Filter Tabs: Semua | Terbit | Draft Berita | Pengumuman Internal */}
                <div className="flex flex-wrap items-center gap-2">
                    {[
                        { key: 'semua', label: `Semua (${stats.total})` },
                        { key: 'published', label: `Terbit Publik (${stats.published})` },
                        { key: 'draft', label: `Draft Berita (${stats.draft})` },
                        { key: 'internal', label: `Pengumuman Internal (${stats.internal ?? 0})` },
                    ].map((tab) => (
                        <Link
                            key={tab.key}
                            href={route('dashboard.berita', tab.key === 'semua' ? {} : { status: tab.key })}
                            className={`px-4 py-2 rounded-[4px] text-xs font-semibold uppercase tracking-[0.06em] border transition-colors ${
                                statusFilter === tab.key
                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                    : 'bg-[var(--surface)] text-[var(--text-secondary)] border-[var(--border)] hover:text-[var(--text)]'
                            }`}
                        >
                            {tab.label}
                        </Link>
                    ))}
                </div>

                {/* News Table / List */}
                <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
                    <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-slate-800">Daftar Pengumuman & Berita</h2>
                            <p className="text-xs text-slate-400 mt-0.5">Kelola, edit, atau hapus publikasi berita yang ditampilkan pada website resmi FKTP.</p>
                        </div>
                        <span className="text-xs font-semibold bg-slate-100 text-slate-600 px-3 py-1 rounded-full">
                            {beritaList.total} Berita
                        </span>
                    </div>

                    {items.length === 0 ? (
                        <div className="p-12 text-center">
                            <div className="w-16 h-16 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-4">
                                <span className="material-symbols-outlined text-[32px]">feed</span>
                            </div>
                            <h3 className="text-base font-bold text-slate-700">Belum ada berita yang diunggah</h3>
                            <p className="text-sm text-slate-400 mt-1 max-w-sm mx-auto">
                                Klik tombol "Tulis Berita Baru" atau gunakan fitur "Impor CSV" untuk memasukkan berita secara massal.
                            </p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {items.map((item) => (
                                <div key={item.id} className="p-5 sm:p-6 hover:bg-slate-50/60 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4">
                                    <div className="flex items-start gap-4">
                                        <img
                                            src={item.gambar_utama}
                                            alt={item.judul}
                                            className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover shrink-0 border border-slate-100 shadow-sm"
                                            onError={(e) => {
                                                (e.currentTarget as HTMLImageElement).src = 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=300&q=80';
                                            }}
                                        />
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2 mb-1.5">
                                                <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-blue-50 text-blue-700">
                                                    {item.kategori?.nama || 'Umum'}
                                                </span>
                                                {item.is_featured && (
                                                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-amber-50 text-amber-700 flex items-center gap-1">
                                                        <span className="material-symbols-outlined text-[13px]">star</span>
                                                        <span>Featured</span>
                                                    </span>
                                                )}
                                                {item.rincian_prestasi && (
                                                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-amber-100 text-amber-800">
                                                        {item.rincian_prestasi}
                                                    </span>
                                                )}
                                                {item.target_audiens && item.target_audiens !== 'publik' && (
                                                    <span className="px-2.5 py-0.5 rounded-lg text-xs font-semibold bg-purple-100 text-purple-800">
                                                        {targetAudiensOptions[item.target_audiens] ?? item.target_audiens}
                                                    </span>
                                                )}
                                                <button
                                                    type="button"
                                                    onClick={() => router.post(route('dashboard.berita.publish', item.id), {}, { preserveScroll: true })}
                                                    title={item.is_published ? 'Klik untuk jadikan Draft' : 'Klik untuk Terbitkan'}
                                                    className={`px-2.5 py-0.5 rounded-lg text-xs font-semibold cursor-pointer ${
                                                        item.is_published
                                                            ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                            : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                                                    }`}
                                                >
                                                    {item.is_published ? 'Tayang' : 'Draft • Klik Terbitkan'}
                                                </button>
                                            </div>

                                            <h3 className="text-base sm:text-lg font-bold text-slate-800 line-clamp-1">
                                                {item.judul}
                                            </h3>
                                            <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 mt-1">
                                                {item.ringkasan}
                                            </p>

                                            {item.hashtags && (
                                                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                                    {item.hashtags.split(/[,\s]+/).filter(Boolean).map((tag, tIdx) => (
                                                        <span key={tIdx} className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-600 text-[11px] font-medium">
                                                            #{tag.replace(/^#/, '')}
                                                        </span>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-400">
                                                <span className="flex items-center gap-1">
                                                    <span className="material-symbols-outlined text-[14px]">person</span>
                                                    <span>{item.penulis?.name || 'Admin'}</span>
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <span className="material-symbols-outlined text-[14px]">calendar_today</span>
                                                    <span>{new Date(item.created_at).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <span className="material-symbols-outlined text-[14px]">schedule</span>
                                                    <span>{item.estimasi_baca}</span>
                                                </span>
                                                <span className="flex items-center gap-1">
                                                    <span className="material-symbols-outlined text-[14px]">visibility</span>
                                                    <span>{item.jumlah_pembaca} pembaca</span>
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Action Buttons */}
                                    <div className="flex items-center gap-2 self-end md:self-center shrink-0">
                                        <a
                                            href={`/berita/${item.slug}`}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-all"
                                            title="Buka tampilan di web publik"
                                        >
                                            <span className="material-symbols-outlined text-[15px]">visibility</span>
                                            <span>Baca</span>
                                        </a>

                                        {canCreate && (
                                            <>
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenEdit(item)}
                                                    className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-700 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                                                    title="Edit berita ini"
                                                >
                                                    <span className="material-symbols-outlined text-[15px]">edit</span>
                                                    <span>Edit</span>
                                                </button>

                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(item.id, item.judul)}
                                                    className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
                                                    title="Hapus berita ini"
                                                >
                                                    <span className="material-symbols-outlined text-[15px]">delete</span>
                                                    <span>Hapus</span>
                                                </button>
                                            </>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}

                    {/* Pagination */}
                    {beritaList.last_page > 1 && (
                        <div className="p-4 border-t border-slate-100 flex items-center justify-center gap-1">
                            {beritaList.links.map((link, idx) => (
                                <Link
                                    key={idx}
                                    href={link.url || '#'}
                                    preserveScroll
                                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                                        link.active
                                            ? 'bg-blue-600 text-white'
                                            : !link.url
                                            ? 'text-slate-300 pointer-events-none'
                                            : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                    }`}
                                    dangerouslySetInnerHTML={{ __html: link.label }}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {/* Modal Tulis Berita Baru */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1128]/70">
                    <div className="bg-[var(--surface)] text-[var(--text)] rounded-[4px] max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-[var(--border)]">
                        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface-alt)]">
                            <div>
                                <h3 className="font-serif text-xl font-semibold text-[var(--text)]">Tulis Berita / Pengumuman</h3>
                                <p className="text-xs text-[var(--text-secondary)] mt-0.5">Dapat disimpan sebagai Draft, ditayangkan Publik, atau Pengumuman Internal khusus role tertentu.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowCreateModal(false)}
                                className="w-8 h-8 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] flex items-center justify-center cursor-pointer"
                            >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleCreateSubmit} className="p-6 overflow-y-auto flex flex-col gap-5">
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                    Judul Berita / Pengumuman <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={createForm.data.judul}
                                    onChange={(e) => createForm.setData('judul', e.target.value)}
                                    placeholder="Contoh: Jadwal Rapat Koordinasi Pengurus & Mentor"
                                    className="w-full px-4 py-2.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)]"
                                />
                                {createForm.errors.judul && <p className="text-xs text-red-500 mt-1">{createForm.errors.judul}</p>}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                        Kategori <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        required
                                        value={createForm.data.kategori_id}
                                        onChange={(e) => createForm.setData('kategori_id', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)]"
                                    >
                                        <option value="" disabled>Pilih Kategori...</option>
                                        {kategoriList.map((kat) => (
                                            <option key={kat.id} value={kat.id}>{kat.nama}</option>
                                        ))}
                                    </select>
                                    {createForm.errors.kategori_id && <p className="text-xs text-red-500 mt-1">{createForm.errors.kategori_id}</p>}
                                </div>

                                <div>
                                    <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                        Target Audiens <span className="text-red-500">*</span>
                                    </label>
                                    <select
                                        required
                                        value={createForm.data.target_audiens}
                                        onChange={(e) => createForm.setData('target_audiens', e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)]"
                                    >
                                        {Object.entries(targetAudiensOptions).map(([val, label]) => (
                                            <option key={val} value={val}>{label}</option>
                                        ))}
                                    </select>
                                    {Object.keys(targetAudiensOptions).length === 1 && targetAudiensOptions.pengurus && (
                                        <p className="text-[11px] text-amber-600 dark:text-amber-400 mt-1.5 font-medium">
                                            Khusus Mentor: Pengumuman ini hanya akan dilihat oleh Pengurus FKTP saja.
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                    Status Publikasi
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => createForm.setData('is_published', true)}
                                        className={`py-2.5 px-4 rounded-[4px] border text-xs font-semibold transition-colors ${
                                            createForm.data.is_published
                                                ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                                : 'bg-[var(--bg)] text-[var(--text-secondary)] border-[var(--border)]'
                                        }`}
                                    >
                                        Terbitkan Langsung
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => createForm.setData('is_published', false)}
                                        className={`py-2.5 px-4 rounded-[4px] border text-xs font-semibold transition-colors ${
                                            !createForm.data.is_published
                                                ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                                : 'bg-[var(--bg)] text-[var(--text-secondary)] border-[var(--border)]'
                                        }`}
                                    >
                                        Simpan sebagai Draft
                                    </button>
                                </div>
                            </div>

                            {/* Rincian Prestasi (Tanpa Tipe Medali/Sertifikat/Piala) */}
                            {(() => {
                                const selectedKat = kategoriList.find((k) => String(k.id) === String(createForm.data.kategori_id));
                                const isPrestasi = selectedKat?.slug?.includes('prestasi') || selectedKat?.nama?.toLowerCase().includes('prestasi');
                                if (!isPrestasi) return null;
                                return (
                                    <div className="p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] space-y-2">
                                        <label className="block text-xs font-semibold text-[var(--text)] uppercase tracking-[0.06em]">
                                            Rincian Juara / Kejuaraan (Opsional)
                                        </label>
                                        <input
                                            type="text"
                                            value={createForm.data.rincian_prestasi}
                                            onChange={(e) => createForm.setData('rincian_prestasi', e.target.value)}
                                            placeholder="Contoh: Juara 1 LKS Tingkat Provinsi 2026"
                                            className="w-full px-4 py-2.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-xs focus:outline-none focus:border-[var(--btn-primary)]"
                                        />
                                    </div>
                                );
                            })()}

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                    Ringkasan Singkat (Lead Paragraph) <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    required
                                    rows={2}
                                    value={createForm.data.ringkasan}
                                    onChange={(e) => createForm.setData('ringkasan', e.target.value)}
                                    placeholder="Ringkasan 1-2 kalimat pengantar yang menarik pembaca..."
                                    className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)] resize-none"
                                />
                                {createForm.errors.ringkasan && <p className="text-xs text-red-500 mt-1">{createForm.errors.ringkasan}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                    Isi Konten Berita Lengkap <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    required
                                    rows={6}
                                    value={createForm.data.konten}
                                    onChange={(e) => createForm.setData('konten', e.target.value)}
                                    placeholder="Tuliskan isi berita secara lengkap di sini. Anda dapat menulis beberapa paragraf..."
                                    className="w-full px-4 py-3 rounded-2xl bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)] font-sans"
                                />
                                {createForm.errors.konten && <p className="text-xs text-red-500 mt-1">{createForm.errors.konten}</p>}
                            </div>

                            {/* Input Hashtag */}
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5 flex items-center justify-between">
                                    <span>Hashtag Berita (#)</span>
                                    <span className="text-[11px] font-normal text-slate-400">Pisahkan dengan spasi atau koma</span>
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">#</span>
                                    <input
                                        type="text"
                                        value={createForm.data.hashtags}
                                        onChange={(e) => createForm.setData('hashtags', e.target.value)}
                                        placeholder="Inovasi, Robotika, Prestasi, LKS2025"
                                        className="w-full pl-8 pr-4 py-2.5 rounded-2xl bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)]"
                                    />
                                </div>
                                {createForm.errors.hashtags && <p className="text-xs text-red-500 mt-1">{createForm.errors.hashtags}</p>}
                            </div>

                            {/* Foto Sampul */}
                            <div className="p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)]">
                                <div className="flex items-center justify-between gap-2 mb-3">
                                    <label className="text-xs font-semibold text-[var(--text)] uppercase tracking-[0.06em]">
                                        Foto Sampul Berita
                                    </label>
                                    <div className="flex rounded-[4px] bg-[var(--bg)] border border-[var(--border)] p-0.5 text-xs font-semibold">
                                        <button
                                            type="button"
                                            onClick={() => setCreateImageMode('upload')}
                                            className={`px-3 py-1 rounded-[3px] transition-colors cursor-pointer ${
                                                createImageMode === 'upload'
                                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)]'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                                            }`}
                                        >
                                            Upload File
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setCreateImageMode('url')}
                                            className={`px-3 py-1 rounded-[3px] transition-colors cursor-pointer ${
                                                createImageMode === 'url'
                                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)]'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                                            }`}
                                        >
                                            URL Link Web
                                        </button>
                                    </div>
                                </div>

                                {createImageMode === 'upload' ? (
                                    <div>
                                        <input
                                            ref={createFileRef}
                                            type="file"
                                            accept="image/*"
                                            onChange={handleCreateFileChange}
                                            className="w-full text-xs text-[var(--text-secondary)] file:mr-4 file:py-2 file:px-4 file:rounded-[4px] file:border file:border-[var(--border)] file:text-xs file:font-semibold file:bg-[var(--bg)] file:text-[var(--text)] hover:file:border-[var(--btn-primary)] cursor-pointer"
                                        />
                                        <p className="text-[11px] text-[var(--text-secondary)] mt-1.5">Format: JPG, PNG, atau WEBP. Maks 5 MB.</p>
                                    </div>
                                ) : (
                                    <div>
                                        <input
                                            type="url"
                                            value={createForm.data.gambar_url}
                                            onChange={(e) => {
                                                createForm.setData('gambar_url', e.target.value);
                                                setCreatePreviewUrl(e.target.value || null);
                                            }}
                                            placeholder="https://images.unsplash.com/photo-..."
                                            className="w-full px-4 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-xs focus:outline-none focus:border-[var(--btn-primary)] transition-all"
                                        />
                                        <p className="text-[11px] text-[var(--text-secondary)] mt-1.5">Masukkan link gambar online yang valid.</p>
                                    </div>
                                )}

                                {createPreviewUrl && (
                                    <div className="mt-3 relative w-full h-36 rounded-[4px] overflow-hidden border border-[var(--border)]">
                                        <img src={createPreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                                    </div>
                                )}

                                <div className="mt-3">
                                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                        Keterangan Foto (Caption)
                                    </label>
                                    <input
                                        type="text"
                                        value={createForm.data.caption_gambar}
                                        onChange={(e) => createForm.setData('caption_gambar', e.target.value)}
                                        placeholder="Contoh: Suasana saat presentasi inovasi teknologi"
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-xs focus:outline-none focus:border-[var(--btn-primary)] transition-all"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)]">
                                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={createForm.data.is_published}
                                        onChange={(e) => createForm.setData('is_published', e.target.checked)}
                                        className="w-4 h-4 rounded accent-[var(--btn-primary)] border-[var(--border)] bg-[var(--bg)]"
                                    />
                                    <span className="text-xs font-semibold text-[var(--text)]">
                                        Langsung Terbitkan ke Publik
                                    </span>
                                </label>

                                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={createForm.data.is_featured}
                                        onChange={(e) => createForm.setData('is_featured', e.target.checked)}
                                        className="w-4 h-4 rounded accent-amber-500 border-[var(--border)] bg-[var(--bg)]"
                                    />
                                    <span className="text-xs font-semibold text-[var(--text)]">
                                        Jadikan Berita Utama (Featured)
                                    </span>
                                </label>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border)]">
                                <button
                                    type="button"
                                    onClick={() => setShowCreateModal(false)}
                                    className="px-5 py-2.5 rounded-[4px] bg-[var(--surface-alt)] hover:bg-[var(--bg)] text-[var(--text)] border border-[var(--border)] text-sm font-semibold transition-all cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={createForm.processing}
                                    className="px-6 py-2.5 rounded-[4px] bg-[var(--btn-primary)] hover:opacity-90 disabled:opacity-50 text-[var(--btn-primary-text)] text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer"
                                >
                                    {createForm.processing ? (
                                        <>
                                            <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                                            <span>Menyimpan...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="material-symbols-outlined text-[18px]">send</span>
                                            <span>Simpan & Publikasikan</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Edit Berita */}
            {showEditModal && editingItem && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1128]/70">
                    <div className="bg-[var(--surface)] text-[var(--text)] rounded-[4px] max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-[var(--border)]">
                        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface-alt)]">
                            <div>
                                <h3 className="font-serif text-xl font-semibold text-[var(--text)]">Edit Berita / Pengumuman</h3>
                                <p className="text-xs text-[var(--text-secondary)] mt-0.5">Perbarui konten, audiens, atau status publikasi berita ini.</p>
                            </div>
                            <button
                                type="button"
                                onClick={() => {
                                    setShowEditModal(false);
                                    setEditingItem(null);
                                }}
                                className="w-8 h-8 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] flex items-center justify-center cursor-pointer"
                            >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleEditSubmit} className="p-6 overflow-y-auto flex flex-col gap-5">
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                    Judul Berita <span className="text-red-500">*</span>
                                </label>
                                <input
                                    type="text"
                                    required
                                    value={editForm.data.judul}
                                    onChange={(e) => editForm.setData('judul', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)]"
                                />
                                {editForm.errors.judul && <p className="text-xs text-red-500 mt-1">{editForm.errors.judul}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                    Kategori Berita <span className="text-red-500">*</span>
                                </label>
                                <select
                                    required
                                    value={editForm.data.kategori_id}
                                    onChange={(e) => editForm.setData('kategori_id', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)]"
                                >
                                    <option value="" disabled>Pilih Kategori...</option>
                                    {kategoriList.map((kat) => (
                                        <option key={kat.id} value={kat.id}>{kat.nama}</option>
                                    ))}
                                </select>
                                {editForm.errors.kategori_id && <p className="text-xs text-red-500 mt-1">{editForm.errors.kategori_id}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                    Target Audiens <span className="text-red-500">*</span>
                                </label>
                                <select
                                    required
                                    value={editForm.data.target_audiens}
                                    onChange={(e) => editForm.setData('target_audiens', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)]"
                                >
                                    {Object.entries(targetAudiensOptions).map(([val, label]) => (
                                        <option key={val} value={val}>{label}</option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                    Status Publikasi
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                    <button
                                        type="button"
                                        onClick={() => editForm.setData('is_published', true)}
                                        className={`py-2.5 px-4 rounded-[4px] border text-xs font-semibold transition-colors ${
                                            editForm.data.is_published
                                                ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                                : 'bg-[var(--bg)] text-[var(--text-secondary)] border-[var(--border)]'
                                        }`}
                                    >
                                        Terbitkan
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => editForm.setData('is_published', false)}
                                        className={`py-2.5 px-4 rounded-[4px] border text-xs font-semibold transition-colors ${
                                            !editForm.data.is_published
                                                ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)] border-[var(--btn-primary)]'
                                                : 'bg-[var(--bg)] text-[var(--text-secondary)] border-[var(--border)]'
                                        }`}
                                    >
                                        Simpan sebagai Draft
                                    </button>
                                </div>
                            </div>

                            {/* Rincian Prestasi (Tanpa Tipe Medali/Sertifikat/Piala) */}
                            {(() => {
                                const selectedKat = kategoriList.find((k) => String(k.id) === String(editForm.data.kategori_id));
                                const isPrestasi = selectedKat?.slug?.includes('prestasi') || selectedKat?.nama?.toLowerCase().includes('prestasi');
                                if (!isPrestasi) return null;
                                return (
                                    <div className="p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] space-y-2">
                                        <label className="block text-xs font-semibold text-[var(--text)] uppercase tracking-[0.06em]">
                                            Rincian Juara / Kejuaraan (Opsional)
                                        </label>
                                        <input
                                            type="text"
                                            value={editForm.data.rincian_prestasi}
                                            onChange={(e) => editForm.setData('rincian_prestasi', e.target.value)}
                                            placeholder="Contoh: Juara 1 LKS Tingkat Provinsi 2026"
                                            className="w-full px-4 py-2.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-xs focus:outline-none focus:border-[var(--btn-primary)]"
                                        />
                                    </div>
                                );
                            })()}

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                    Ringkasan Singkat (Lead Paragraph) <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    required
                                    rows={2}
                                    value={editForm.data.ringkasan}
                                    onChange={(e) => editForm.setData('ringkasan', e.target.value)}
                                    className="w-full px-4 py-2.5 rounded-2xl bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)] resize-none"
                                />
                                {editForm.errors.ringkasan && <p className="text-xs text-red-500 mt-1">{editForm.errors.ringkasan}</p>}
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5">
                                    Isi Konten Berita Lengkap <span className="text-red-500">*</span>
                                </label>
                                <textarea
                                    required
                                    rows={6}
                                    value={editForm.data.konten}
                                    onChange={(e) => editForm.setData('konten', e.target.value)}
                                    className="w-full px-4 py-3 rounded-2xl bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)] font-sans"
                                />
                                {editForm.errors.konten && <p className="text-xs text-red-500 mt-1">{editForm.errors.konten}</p>}
                            </div>

                            {/* Input Hashtag */}
                            <div>
                                <label className="block text-xs font-semibold text-[var(--text-secondary)] uppercase tracking-[0.06em] mb-1.5 flex items-center justify-between">
                                    <span>Hashtag Berita (#)</span>
                                    <span className="text-[11px] font-normal text-slate-400">Pisahkan dengan spasi atau koma</span>
                                </label>
                                <div className="relative">
                                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-sm">#</span>
                                    <input
                                        type="text"
                                        value={editForm.data.hashtags}
                                        onChange={(e) => editForm.setData('hashtags', e.target.value)}
                                        placeholder="Inovasi, Robotika, Prestasi, LKS2025"
                                        className="w-full pl-8 pr-4 py-2.5 rounded-2xl bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-sm focus:outline-none focus:border-[var(--btn-primary)]"
                                    />
                                </div>
                                {editForm.errors.hashtags && <p className="text-xs text-red-500 mt-1">{editForm.errors.hashtags}</p>}
                            </div>

                            {/* Foto Sampul */}
                            <div className="p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)]">
                                <div className="flex items-center justify-between gap-2 mb-3">
                                    <label className="text-xs font-semibold text-[var(--text)] uppercase tracking-[0.06em]">
                                        Foto Sampul Berita
                                    </label>
                                    <div className="flex rounded-[4px] bg-[var(--bg)] border border-[var(--border)] p-0.5 text-xs font-semibold">
                                        <button
                                            type="button"
                                            onClick={() => setEditImageMode('url')}
                                            className={`px-3 py-1 rounded-[3px] transition-colors cursor-pointer ${
                                                editImageMode === 'url'
                                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)]'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                                            }`}
                                        >
                                            URL Link Web
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setEditImageMode('upload')}
                                            className={`px-3 py-1 rounded-[3px] transition-colors cursor-pointer ${
                                                editImageMode === 'upload'
                                                    ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)]'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text)]'
                                            }`}
                                        >
                                            Ganti File Baru
                                        </button>
                                    </div>
                                </div>

                                {editImageMode === 'upload' ? (
                                    <div>
                                        <input
                                            ref={editFileRef}
                                            type="file"
                                            accept="image/*"
                                            onChange={handleEditFileChange}
                                            className="w-full text-xs text-[var(--text-secondary)] file:mr-4 file:py-2 file:px-4 file:rounded-[4px] file:border file:border-[var(--border)] file:text-xs file:font-semibold file:bg-[var(--bg)] file:text-[var(--text)] hover:file:border-[var(--btn-primary)] cursor-pointer"
                                        />
                                        <p className="text-[11px] text-[var(--text-secondary)] mt-1.5">Pilih file baru jika ingin mengganti foto saat ini.</p>
                                    </div>
                                ) : (
                                    <div>
                                        <input
                                            type="url"
                                            value={editForm.data.gambar_url}
                                            onChange={(e) => {
                                                editForm.setData('gambar_url', e.target.value);
                                                setEditPreviewUrl(e.target.value || null);
                                            }}
                                            placeholder="https://images.unsplash.com/photo-..."
                                            className="w-full px-4 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-xs focus:outline-none focus:border-[var(--btn-primary)] transition-all"
                                        />
                                    </div>
                                )}

                                {editPreviewUrl && (
                                    <div className="mt-3 relative w-full h-36 rounded-[4px] overflow-hidden border border-[var(--border)]">
                                        <img src={editPreviewUrl} alt="Preview" className="w-full h-full object-cover" />
                                    </div>
                                )}

                                <div className="mt-3">
                                    <label className="block text-[11px] font-semibold text-[var(--text-secondary)] mb-1">
                                        Keterangan Foto (Caption)
                                    </label>
                                    <input
                                        type="text"
                                        value={editForm.data.caption_gambar}
                                        onChange={(e) => editForm.setData('caption_gambar', e.target.value)}
                                        className="w-full px-3 py-2 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[var(--text)] text-xs focus:outline-none focus:border-[var(--btn-primary)] transition-all"
                                    />
                                </div>
                            </div>

                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)]">
                                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={editForm.data.is_published}
                                        onChange={(e) => editForm.setData('is_published', e.target.checked)}
                                        className="w-4 h-4 rounded accent-[var(--btn-primary)] border-[var(--border)] bg-[var(--bg)]"
                                    />
                                    <span className="text-xs font-semibold text-[var(--text)]">
                                        Terbitkan ke Publik (Tayang)
                                    </span>
                                </label>

                                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={editForm.data.is_featured}
                                        onChange={(e) => editForm.setData('is_featured', e.target.checked)}
                                        className="w-4 h-4 rounded accent-amber-500 border-[var(--border)] bg-[var(--bg)]"
                                    />
                                    <span className="text-xs font-semibold text-[var(--text)]">
                                        Jadikan Berita Utama (Featured)
                                    </span>
                                </label>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border)]">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setShowEditModal(false);
                                        setEditingItem(null);
                                    }}
                                    className="px-5 py-2.5 rounded-[4px] bg-[var(--surface-alt)] hover:bg-[var(--bg)] text-[var(--text)] border border-[var(--border)] text-sm font-semibold transition-all cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editForm.processing}
                                    className="px-6 py-2.5 rounded-[4px] bg-[var(--btn-primary)] hover:opacity-90 disabled:opacity-50 text-[var(--btn-primary-text)] text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer"
                                >
                                    {editForm.processing ? (
                                        <>
                                            <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                                            <span>Menyimpan Perubahan...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="material-symbols-outlined text-[18px]">check</span>
                                            <span>Simpan Perubahan</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Impor Berita Word (.docx) */}
            {showImportModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1128]/70">
                    <div className="bg-[var(--surface)] text-[var(--text)] rounded-[4px] max-w-lg w-full shadow-2xl overflow-hidden border border-[var(--border)]">
                        <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface-alt)]">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-[4px] bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
                                    <span className="material-symbols-outlined text-[20px]">upload_file</span>
                                </div>
                                <div>
                                    <h3 className="text-base font-bold text-[var(--text)]">Impor Berita dari Dokumen Word (.docx)</h3>
                                    <p className="text-xs text-[var(--text-secondary)]">Unggah berkas Word (.docx) untuk memasukkan berita beserta fotonya secara otomatis.</p>
                                </div>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowImportModal(false)}
                                className="w-8 h-8 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] flex items-center justify-center transition-all cursor-pointer"
                            >
                                <span className="material-symbols-outlined text-[18px]">close</span>
                            </button>
                        </div>

                        <form onSubmit={handleImportSubmit} className="p-6 flex flex-col gap-5">
                            {/* Download Template Box */}
                            <div className="p-4 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div>
                                    <h4 className="text-xs font-bold text-[var(--text)]">Unduh Format Contoh Dokumen</h4>
                                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                                        Unduh template Word (.docx) resmi yang sudah disiapkan untuk pengisian berita.
                                    </p>
                                </div>
                                <div className="flex items-center gap-2">
                                    <a
                                        href={route('dashboard.berita.template-docx')}
                                        className="px-3 py-1.5 rounded-[4px] bg-[var(--btn-primary)] hover:opacity-90 text-[var(--btn-primary-text)] text-xs font-bold flex items-center gap-1.5 transition-all shrink-0"
                                        title="Unduh template Microsoft Word (.docx)"
                                    >
                                        <span className="material-symbols-outlined text-[15px]">description</span>
                                        <span>Template Word (.docx)</span>
                                    </a>
                                </div>
                            </div>

                            {/* Word Document Instructions */}
                            <div className="text-xs text-[var(--text-secondary)] space-y-2 bg-[var(--bg)] p-4 rounded-[4px] border border-[var(--border)]">
                                <div className="flex items-start gap-2">
                                    <span className="material-symbols-outlined text-[var(--btn-primary)] text-[18px] shrink-0 mt-0.5">info</span>
                                    <div>
                                        <p className="font-bold text-[var(--text)] text-[11px]">Panduan Penyusunan Dokumen Word (.docx):</p>
                                        <ul className="list-disc list-inside space-y-1 text-[var(--text-secondary)] text-[11px] mt-1">
                                            <li>Awali dengan <code className="bg-[var(--surface-alt)] px-1 py-0.5 rounded text-[var(--text)]">Judul: ...</code></li>
                                            <li>Tentukan <code className="bg-[var(--surface-alt)] px-1 py-0.5 rounded text-[var(--text)]">Kategori: ...</code> (misal: Prestasi & Juara, Kegiatan)</li>
                                            <li>Tuliskan <code className="bg-[var(--surface-alt)] px-1 py-0.5 rounded text-[var(--text)]">Ringkasan: ...</code> (1-2 kalimat ringkas)</li>
                                            <li>Tuliskan <code className="bg-[var(--surface-alt)] px-1 py-0.5 rounded text-[var(--text)]">Konten: ...</code> lalu isi paragraf berita secara lengkap</li>
                                            <li>Foto yang disisipkan di dalam dokumen Word akan otomatis diekstrak menjadi gambar utama berita!</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>

                            {/* File Input */}
                            <div>
                                <label className="block text-xs font-bold text-[var(--text-secondary)] uppercase tracking-wider mb-2">
                                    Pilih Berkas Dokumen Word (.docx) <span className="text-red-500">*</span>
                                </label>
                                <input
                                    ref={importFileRef}
                                    type="file"
                                    required
                                    accept=".docx"
                                    onChange={(e) => importForm.setData('file', e.target.files?.[0] || null)}
                                    className="w-full text-xs text-[var(--text-secondary)] file:mr-4 file:py-2 file:px-4 file:rounded-[4px] file:border file:border-[var(--border)] file:text-xs file:font-semibold file:bg-[var(--surface-alt)] file:text-[var(--text)] hover:file:border-[var(--btn-primary)] cursor-pointer border border-[var(--border)] rounded-[4px] p-2 bg-[var(--bg)]"
                                />
                                {importForm.errors.file && (
                                    <p className="text-xs text-red-500 mt-1">{importForm.errors.file}</p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-3 border-t border-[var(--border)]">
                                <button
                                    type="button"
                                    onClick={() => setShowImportModal(false)}
                                    className="px-5 py-2.5 rounded-[4px] bg-[var(--surface-alt)] hover:bg-[var(--bg)] text-[var(--text)] border border-[var(--border)] text-sm font-semibold transition-all cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={importForm.processing || !importForm.data.file}
                                    className="px-6 py-2.5 rounded-[4px] bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-sm font-semibold transition-all flex items-center gap-2 cursor-pointer"
                                >
                                    {importForm.processing ? (
                                        <>
                                            <span className="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
                                            <span>Mengimpor Data...</span>
                                        </>
                                    ) : (
                                        <>
                                            <span className="material-symbols-outlined text-[18px]">publish</span>
                                            <span>Unggah & Proses Impor</span>
                                        </>
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}
