import { useEffect, useState } from 'react';
import { ChevronDown, HelpCircle, MessageSquare, Search, X } from '@/Components/Icons';

interface FaqModalProps {
    isOpen: boolean;
    onClose: () => void;
}

interface FaqItem {
    question: string;
    answer: string;
    category: string;
}

export default function FaqModal({ isOpen, onClose }: FaqModalProps) {
    const [search, setSearch] = useState('');
    const [openIndex, setOpenIndex] = useState<number | null>(0);

    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const faqs: FaqItem[] = [
        {
            category: 'Keanggotaan',
            question: 'Apa itu Forum Kancah Teknologi Pembangunan Bandung (FKTP)?',
            answer:
                'FKTP Bandung adalah organisasi ekstrakurikuler yang mewadahi eksplorasi teknologi, riset rekayasa, inovasi terapan, dan kepemimpinan siswa dalam satu komunitas kolaboratif di Kota Bandung.',
        },
        {
            category: 'Pendaftaran',
            question: 'Bagaimana alur pendaftaran calon anggota baru?',
            answer:
                'Calon anggota cukup mengisi formulir pada menu "Pendaftaran" di website ini. Data yang masuk akan berstatus "Menunggu Konfirmasi" dan ditinjau oleh Pengurus/Admin FKTP. Anda akan dihubungi melalui nomor WhatsApp aktif atau Email untuk verifikasi dan orientasi.',
        },
        {
            category: 'Syarat & Akun',
            question: 'Mengapa nomor WhatsApp dan Email dibutuhkan saat mendaftar?',
            answer:
                'Nomor WhatsApp digunakan untuk koordinasi cepat hasil seleksi dan jadwal kumpul perdana, sedangkan Email diperlukan sebagai kredensial resmi pembuatan akun anggota saat status Anda telah diterima.',
        },
        {
            category: 'Kegiatan',
            question: 'Apakah publik dapat melihat seluruh jadwal kegiatan?',
            answer:
                'Publik dan pengunjung umum dapat melihat ringkasan agenda kegiatan publik di menu "Kegiatan". Detail mendalam, presensi kehadiran, serta materi internal khusus diperuntukkan bagi Anggota resmi yang telah login ke akun anggota.',
        },
        {
            category: 'Aplikasi Android',
            question: 'Kapan aplikasi mobile Android FKTP digunakan?',
            answer:
                'Aplikasi mobile Android FKTP dirancang khusus untuk anggota aktif, pengurus, mentor, dan pembina untuk mengelola presensi digital berbasis QR, pencatatan jadwal harian, dan koordinasi internal divisi ekskul.',
        },
    ];

    const filteredFaqs = faqs.filter(
        (f) =>
            f.question.toLowerCase().includes(search.toLowerCase()) ||
            f.answer.toLowerCase().includes(search.toLowerCase()) ||
            f.category.toLowerCase().includes(search.toLowerCase())
    );

    return (
        <div
            role="dialog"
            aria-modal="true"
            aria-label="Tanya Jawab & Bantuan (FAQ)"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1128]/70"
            onClick={(e) => {
                if (e.target === e.currentTarget) onClose();
            }}
        >
            <div className="bg-[var(--surface)] border border-[var(--border)] rounded-[4px] w-full max-w-2xl overflow-hidden flex flex-col max-h-[85vh]">
                {/* Header */}
                <div className="px-6 py-4 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface-alt)]">
                    <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--btn-primary)] flex items-center justify-center">
                            <HelpCircle size={18} />
                        </div>
                        <div>
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">
                                Tanya Jawab &amp; Bantuan (FAQ)
                            </h3>
                            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--text-secondary)]">
                                Dokumentasi Umum FKTP Bandung
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="w-8 h-8 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text)] flex items-center justify-center transition-colors"
                        aria-label="Tutup"
                    >
                        <X size={16} />
                    </button>
                </div>

                {/* Search */}
                <div className="p-6 pb-3">
                    <div className="relative">
                        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)]" />
                        <input
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            placeholder="Cari pertanyaan atau topik bantuan..."
                            className="w-full pl-10 pr-4 py-2.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] focus:outline-none focus:border-[var(--btn-primary)]"
                        />
                    </div>
                </div>

                {/* Accordion */}
                <div className="p-6 pt-2 overflow-y-auto space-y-2 flex-1 no-scrollbar">
                    {filteredFaqs.length === 0 ? (
                        <div className="text-center py-8 text-sm text-[var(--text-secondary)]">
                            Tidak ditemukan jawaban untuk kata kunci "{search}".
                        </div>
                    ) : (
                        filteredFaqs.map((faq, idx) => (
                            <div
                                key={idx}
                                className="rounded-[4px] border border-[var(--border)] overflow-hidden bg-[var(--surface)]"
                            >
                                <button
                                    type="button"
                                    onClick={() => setOpenIndex(openIndex === idx ? null : idx)}
                                    aria-expanded={openIndex === idx}
                                    className="w-full p-4 text-left flex items-center justify-between gap-3 hover:bg-[var(--surface-alt)] transition-colors"
                                >
                                    <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                                        <span className="font-mono text-[10px] uppercase tracking-[0.12em] px-2 py-0.5 rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] text-[var(--btn-primary)] w-fit">
                                            {faq.category}
                                        </span>
                                        <span className="text-[15px] font-semibold text-[var(--text)]">
                                            {faq.question}
                                        </span>
                                    </div>
                                    <ChevronDown
                                        size={16}
                                        className={`text-[var(--text-secondary)] transition-transform duration-200 ${
                                            openIndex === idx ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>
                                {openIndex === idx && (
                                    <div className="px-4 pb-4 pt-3 text-[15px] text-[var(--text-secondary)] leading-[1.7] border-t border-[var(--border)] bg-[var(--bg)]">
                                        {faq.answer}
                                    </div>
                                )}
                            </div>
                        ))
                    )}
                </div>

                {/* Footer */}
                <div className="px-6 py-4 bg-[var(--surface-alt)] border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
                    <span className="text-xs text-[var(--text-secondary)]">
                        Punya pertanyaan lain? Hubungi narahubung kami.
                    </span>
                    <a
                        href="https://api.whatsapp.com/send?phone=6283876509110&text=Halo%20Pengurus%20FKTP,%20saya%20ingin%20bertanya"
                        target="_blank"
                        rel="noreferrer"
                        className="editorial-btn-primary inline-flex items-center gap-2 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.12em]"
                    >
                        <MessageSquare size={14} />
                        <span>Chat Pengurus</span>
                    </a>
                </div>
            </div>
        </div>
    );
}
