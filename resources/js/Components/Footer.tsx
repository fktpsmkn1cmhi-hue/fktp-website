import { Link } from '@inertiajs/react';
import { ArrowUpRight, Mail, MapPin, Phone, Radio, Camera, Video, Share2 } from '@/Components/Icons';

export default function Footer() {
    return (
        <footer className="w-full bg-[#0A1128] text-white border-t border-[#1F2B52] pt-16 pb-20">
            <div className="max-w-[1280px] mx-auto px-4 sm:px-8 lg:px-12">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pb-12 border-b border-[#1F2B52]">
                    {/* Brand Manifesto (5 cols) */}
                    <div className="lg:col-span-5 space-y-4">
                        <div className="flex items-center gap-3">
                            <img
                                src="/images/logo-fktp.jpg"
                                alt="Logo FKTP SMKN 1 Cimahi"
                                className="h-14 w-auto max-w-[112px] object-contain rounded-[4px] bg-white px-2 py-1 border border-[#1F2B52]"
                            />
                            <div>
                                <div className="font-serif text-2xl font-semibold leading-none tracking-tight text-white">
                                    FKTP SMKN 1 Cimahi
                                </div>
                                <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#98A4C4] mt-1">
                                    Forum Kancah Teknologi Pembangunan
                                </div>
                            </div>
                        </div>

                        <p className="text-[15px] text-[#98A4C4] leading-[1.7] max-w-md">
                            Website Resmi Ekstrakurikuler FKTP SMKN 1 Cimahi. Wadah eksplorasi teknologi terapan, kreativitas rekayasa, dan kolaborasi kepemimpinan siswa.
                        </p>

                        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-[4px] border border-[#1F2B52] bg-[#0E1733]">
                            <span className="w-2 h-2 rounded-[2px] bg-[#39FF88]" aria-hidden="true" />
                            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#EDF1FA]">
                                Ekstrakurikuler Resmi SMKN 1 Cimahi
                            </span>
                        </div>
                    </div>

                    {/* Nav Index (3 cols) */}
                    <div className="lg:col-span-3 space-y-4">
                        <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#39FF88]">
                            Indeks Navigasi
                        </h4>
                        <ul className="space-y-3 text-sm">
                            <li>
                                <Link href="/" className="text-[#DCE3F5] hover:text-[#39FF88] transition-colors flex items-center justify-between">
                                    <span>Halaman Utama</span>
                                    <ArrowUpRight size={14} className="opacity-50" />
                                </Link>
                            </li>
                            <li>
                                <Link href="/tentang" className="text-[#DCE3F5] hover:text-[#39FF88] transition-colors flex items-center justify-between">
                                    <span>Tentang &amp; Struktur</span>
                                    <ArrowUpRight size={14} className="opacity-50" />
                                </Link>
                            </li>
                            <li>
                                <Link href="/berita" className="text-[#DCE3F5] hover:text-[#39FF88] transition-colors flex items-center justify-between">
                                    <span>Berita &amp; Warta Terkini</span>
                                    <ArrowUpRight size={14} className="opacity-50" />
                                </Link>
                            </li>
                            <li>
                                <Link href="/kegiatan" className="text-[#DCE3F5] hover:text-[#39FF88] transition-colors flex items-center justify-between">
                                    <span>Pusat Kegiatan Siswa</span>
                                    <ArrowUpRight size={14} className="opacity-50" />
                                </Link>
                            </li>
                            <li>
                                <Link href="/kegiatan/kumpul-rutin" className="text-[#DCE3F5] hover:text-[#39FF88] transition-colors flex items-center justify-between">
                                    <span>Kumpul Rutin &amp; Praktik</span>
                                    <ArrowUpRight size={14} className="opacity-50" />
                                </Link>
                            </li>
                            <li>
                                <Link href="/pendaftaran" className="text-[#DCE3F5] hover:text-[#39FF88] transition-colors flex items-center justify-between">
                                    <span>Pendaftaran Anggota Baru</span>
                                    <ArrowUpRight size={14} className="opacity-50" />
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Sekretariat & Saluran Komunitas (4 cols) */}
                    <div className="lg:col-span-4 space-y-6">
                        <div className="space-y-4">
                            <h4 className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#39FF88]">
                                Sekretariat &amp; Kontak
                            </h4>
                            <ul className="space-y-3 text-sm text-[#DCE3F5]">
                                <li className="flex items-start gap-3">
                                    <MapPin size={16} className="text-[#39FF88] mt-1 shrink-0" />
                                    <span>Jl. Mahar Martanegara No. 48, Kelurahan Utama, Kecamatan Cimahi Selatan, Kota Cimahi, Jawa Barat 40533</span>
                                </li>
                                <li className="flex items-center gap-3">
                                    <Mail size={16} className="text-[#39FF88] shrink-0" />
                                    <a href="mailto:fktpsmkn1cmhi@gmail.com" className="hover:text-[#39FF88] transition-colors">
                                        fktpsmkn1cmhi@gmail.com
                                    </a>
                                </li>
                                <li className="flex items-start gap-3">
                                    <Phone size={16} className="text-[#39FF88] mt-0.5 shrink-0" />
                                    <div className="space-y-1">
                                        <a
                                            href="https://api.whatsapp.com/send?phone=6283876509110&text=Halo%20Pengurus%20FKTP%20SMKN%201%20Cimahi,%20saya%20ingin%20bertanya"
                                            target="_blank"
                                            rel="noreferrer"
                                            className="hover:text-[#39FF88] transition-colors block font-medium"
                                        >
                                            +62 838-7650-9110 (WhatsApp Utama)
                                        </a>
                                        <a
                                            href="https://api.whatsapp.com/send?phone=6285187276744&text=Halo%20Pengurus%20FKTP%20SMKN%201%20Cimahi,%20saya%20ingin%20bertanya"
                                            target="_blank"
                                            rel="noreferrer"
                                            className="hover:text-[#39FF88] transition-colors block text-xs text-[#98A4C4]"
                                        >
                                            0851-8727-6744 (Cadangan)
                                        </a>
                                    </div>
                                </li>
                            </ul>
                        </div>

                        <div className="pt-2">
                            <div className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#98A4C4] mb-3">
                                Saluran Komunitas
                            </div>
                            <div className="flex items-center gap-2">
                                <a
                                    href="#"
                                    aria-label="Kanal Publik"
                                    className="w-9 h-9 rounded-[4px] border border-[#1F2B52] bg-[#0E1733] flex items-center justify-center text-[#DCE3F5] hover:border-[#39FF88] hover:text-[#39FF88] transition-colors"
                                >
                                    <Share2 size={16} />
                                </a>
                                <a
                                    href="#"
                                    aria-label="Siaran Berita"
                                    className="w-9 h-9 rounded-[4px] border border-[#1F2B52] bg-[#0E1733] flex items-center justify-center text-[#DCE3F5] hover:border-[#39FF88] hover:text-[#39FF88] transition-colors"
                                >
                                    <Radio size={16} />
                                </a>
                                <a
                                    href="#"
                                    aria-label="Video Dokumentasi"
                                    className="w-9 h-9 rounded-[4px] border border-[#1F2B52] bg-[#0E1733] flex items-center justify-center text-[#DCE3F5] hover:border-[#39FF88] hover:text-[#39FF88] transition-colors"
                                >
                                    <Video size={16} />
                                </a>
                                <a
                                    href="#"
                                    aria-label="Galeri Foto"
                                    className="w-9 h-9 rounded-[4px] border border-[#1F2B52] bg-[#0E1733] flex items-center justify-center text-[#DCE3F5] hover:border-[#39FF88] hover:text-[#39FF88] transition-colors"
                                >
                                    <Camera size={16} />
                                </a>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="pt-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 text-[11px] font-medium uppercase tracking-[0.08em] text-[#98A4C4]">
                    <p>© 2026 Forum Kancah Teknologi Pembangunan (FKTP) SMKN 1 Cimahi.</p>
                    <div className="flex gap-6">
                        <Link href="/tentang" className="hover:text-[#39FF88] transition-colors">
                            Ketentuan Komunitas
                        </Link>
                        <Link href="/kontak" className="hover:text-[#39FF88] transition-colors">
                            Kebijakan Privasi
                        </Link>
                    </div>
                </div>
            </div>
        </footer>
    );
}
