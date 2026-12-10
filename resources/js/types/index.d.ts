export type UserRole = 'admin' | 'pengurus' | 'mentor' | 'anggota' | 'user';

export interface User {
    id: number;
    name: string;
    username?: string;
    email: string;
    role: UserRole;
    no_hp?: string;
    avatar_url?: string;
    email_verified_at?: string;
    is_authorized_officer?: boolean;
    jabatan?: string;
    is_pengurus_inti?: boolean;
    is_verified?: boolean;
    is_verified_by_admin?: boolean;
    divisi?: string | null;
    jurusan?: string | null;
    needs_onboarding?: boolean;
}

export interface KategoriBerita {
    id: number;
    nama: string;
    slug: string;
    warna_badge: string;
    deskripsi?: string;
    berita_count?: number;
}

export interface KomentarBerita {
    id: number;
    berita_id: number;
    user_id?: number;
    nama: string;
    kelas_atau_status: string;
    pesan: string;
    created_at: string;
}

export interface Berita {
    id: number;
    penulis_id: number;
    kategori_id: number;
    judul: string;
    slug: string;
    ringkasan: string;
    konten: string;
    gambar_utama: string;
    caption_gambar?: string;
    estimasi_baca: string;
    jumlah_pembaca: number;
    is_featured: boolean;
    is_published: boolean;
    published_at: string;
    created_at: string;
    tipe_prestasi?: 'piala' | 'medali' | 'sertifikat' | string | null;
    rincian_prestasi?: string | null;
    hashtags?: string | null;
    kategori?: KategoriBerita;
    penulis?: User;
    komentar?: KomentarBerita[];
}

export interface KategoriKegiatan {
    id: number;
    nama: string;
    slug: string;
    deskripsi?: string;
    kegiatan_count?: number;
}

export interface Kegiatan {
    id: number;
    kategori_id: number;
    mentor_id?: number;
    nama_kegiatan: string;
    slug: string;
    deskripsi: string;
    tujuan?: string;
    lokasi: string;
    tipe_lokasi: 'offline' | 'online' | 'hybrid';
    tautan_online?: string;
    tanggal_mulai: string;
    tanggal_selesai?: string;
    waktu_mulai: string;
    waktu_selesai: string;
    kuota_peserta?: number;
    is_public: boolean;
    status: 'direncanakan' | 'berjalan' | 'selesai' | 'dibatalkan';
    gambar_banner?: string;
    kategori?: KategoriKegiatan;
    mentor?: User;
}

export interface DokumentasiKegiatan {
    id: number;
    kegiatan_id: number;
    uploader_id: number;
    judul: string;
    file_path: string;
    tipe: 'foto' | 'video' | 'dokumen';
    caption?: string;
    is_public: boolean;
    created_at: string;
    kegiatan?: Kegiatan;
}

export interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

export interface PaginatedData<T> {
    data: T[];
    current_page: number;
    first_page_url: string;
    from: number | null;
    last_page: number;
    last_page_url: string;
    links: PaginationLink[];
    next_page_url: string | null;
    path: string;
    per_page: number;
    prev_page_url: string | null;
    to: number | null;
    total: number;
}

export type PageProps<
    T extends Record<string, unknown> = Record<string, unknown>,
> = T & {
    auth: {
        user: User | null;
    };
    flash?: {
        success?: string;
        error?: string;
        warning?: string;
    };
};
