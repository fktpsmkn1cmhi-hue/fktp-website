import { useState, useRef, useEffect, FormEvent, KeyboardEvent } from 'react';
import { Head } from '@inertiajs/react';
import DashboardLayout from '@/Layouts/DashboardLayout';

interface PesanItem {
    id: number | string;
    peran_pengirim: 'user' | 'agen';
    pesan: string;
    created_at: string;
}

interface Props {
    initialRiwayat: PesanItem[];
    sisaJatah: number;
    userRole: string;
    userName: string;
}

function getXsrfToken(): string {
    if (typeof document === 'undefined') return '';
    const match = document.cookie.match(/XSRF-TOKEN=([^;]+)/);
    return match ? decodeURIComponent(match[1]) : '';
}

export default function TanyaAgenIndex({ initialRiwayat, sisaJatah: initialJatah, userRole, userName }: Props) {
    const [messages, setMessages] = useState<PesanItem[]>(initialRiwayat || []);
    const [inputPesan, setInputPesan] = useState('');
    const [loading, setLoading] = useState(false);
    const [errorMsg, setErrorMsg] = useState<string | null>(null);
    const [sisaJatah, setSisaJatah] = useState<number>(initialJatah);
    const [showClearModal, setShowClearModal] = useState(false);
    const [clearing, setClearing] = useState(false);

    const chatEndRef = useRef<HTMLDivElement>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const scrollToBottom = () => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    };

    useEffect(() => {
        scrollToBottom();
    }, [messages, loading]);

    // Saran pertanyaan pembuka sesuai peran pengguna
    const getRoleSuggestions = () => {
        switch (userRole) {
            case 'mentor':
                return {
                    title: `Selamat datang, Kak ${userName}!`,
                    desc: 'Sebagai pembina/mentor, Anda dapat berdiskusi seputar evaluasi ketercapaian kegiatan, ide pembinaan anggota pasif, hingga rumusan rekomendasi agenda selanjutnya.',
                    suggestions: [
                        'Bagaimana strategi membimbing anggota yang mulai jarang hadir?',
                        'Bantu susun poin evaluasi kegiatan kumpul rutin pekan ini.',
                        'Berikan ide kegiatan inovatif untuk penguatan minat bakat siswa.',
                    ],
                };
            case 'pengurus':
                return {
                    title: `Halo Rekan Pengurus, ${userName}!`,
                    desc: 'Anda dapat meminta bantuan untuk menyusun draf administrasi, merancang ide kegiatan kreatif per divisi, atau koordinasi program kerja ekstrakurikuler.',
                    suggestions: [
                        'Bantu susun rundown kegiatan pelatihan kepemimpinan siswa.',
                        'Bagaimana cara koordinasi divisi yang efektif untuk event besar?',
                        'Buatkan draf pesan pengingat jadwal kumpul untuk anggota.',
                    ],
                };
            case 'admin':
                return {
                    title: `Selamat datang Administrator, ${userName}!`,
                    desc: 'Asisten Tanya Agen siap membantu manajemen data, analisis kegiatan, koordinasi pengurus & pembina, serta pengembangan Forum Kancah Teknologi Pembangunan Bandung (FKTP).',
                    suggestions: [
                        'Bantu susun timeline dan rencana program kerja FKTP semester ini.',
                        'Bagaimana evaluasi efektivitas kegiatan dan pembinaan anggota?',
                        'Buatkan draf pengumuman resmi dari manajemen FKTP.',
                    ],
                };
            case 'anggota':
                return {
                    title: `Hai ${userName}! Selamat berkegiatan di FKTP.`,
                    desc: 'Saya siap membantumu memahami materi teknologi & inovasi, memberikan tips pengembangan proyek, atau persiapan mengikuti kumpul rutin Forum Kancah Teknologi Pembangunan Bandung (FKTP).',
                    suggestions: [
                        'Bagaimana tips membagi waktu antara tugas sekolah dan ekskul teknologi?',
                        'Apa saja persiapan penting sebelum kumpul rutin pekan depan?',
                        'Bantu jelaskan cara memulai riset atau proyek teknologi sederhana.',
                    ],
                };
            default:
                return {
                    title: `Halo, ${userName}!`,
                    desc: 'Asisten Tanya Agen siap membantu operasional, koordinasi kepengurusan, dan aktivitas Forum Kancah Teknologi Pembangunan Bandung (FKTP).',
                    suggestions: [
                        'Tampilkan ringkasan fungsi dan bantuan apa saja yang tersedia.',
                        'Bagaimana cara memantau progres kegiatan antardivisi?',
                        'Berikan saran pengembangan organisasi ekstrakurikuler teknologi.',
                    ],
                };
        }
    };

    const roleInfo = getRoleSuggestions();

    const handleSendMessage = async (e?: FormEvent) => {
        if (e) e.preventDefault();

        const trimmed = inputPesan.trim();
        if (!trimmed || loading) return;
        if (!trimmed) {
            setErrorMsg('Silakan tuliskan pertanyaan atau pesan terlebih dahulu.');
            return;
        }

        if (trimmed.length > 2000) {
            setErrorMsg('Pesan terlalu panjang (maksimal 2000 karakter).');
            return;
        }

        if (loading) return;

        setErrorMsg(null);
        setInputPesan('');

        // Optimistic update: tampilkan pesan user langsung di bubble
        const tempUserId = `temp-${Date.now()}`;
        const userMsg: PesanItem = {
            id: tempUserId,
            peran_pengirim: 'user',
            pesan: trimmed,
            created_at: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, userMsg]);
        setLoading(true);

        try {
            const res = await fetch('/api/agen/chat', {
                method: 'POST',
                credentials: 'same-origin',
                headers: {
                    'Content-Type': 'application/json',
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
                body: JSON.stringify({ pesan: trimmed }),
            });

            const data = await res.json();

            if (!res.ok) {
                if (res.status === 429) {
                    setErrorMsg(data.message || 'Batas kuota harian untuk chat telah tercapai. Jatah akan direset besok.');
                    setSisaJatah(0);
                } else {
                    setErrorMsg(data.message || 'Terjadi kesalahan saat berkomunikasi dengan Agen.');
                }
                return;
            }

            // Tambahkan jawaban Agen ke state pesan
            const agenMsg: PesanItem = {
                id: `agen-${Date.now()}`,
                peran_pengirim: 'agen',
                pesan: data.data.jawaban,
                created_at: data.data.created_at || new Date().toISOString(),
            };

            setMessages((prev) => [...prev, agenMsg]);
            if (typeof data.data.sisa_jatah === 'number') {
                setSisaJatah(data.data.sisa_jatah);
            }
        } catch {
            setErrorMsg('Tidak dapat terhubung ke server. Periksa koneksi internet Anda.');
        } finally {
            setLoading(false);
            if (textareaRef.current) {
                textareaRef.current.focus();
            }
        }
    };

    const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            handleSendMessage();
        }
    };

    const handleClearHistory = async () => {
        setClearing(true);
        try {
            const res = await fetch('/api/agen/chat/riwayat', {
                method: 'DELETE',
                credentials: 'same-origin',
                headers: {
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                    'X-XSRF-TOKEN': getXsrfToken(),
                },
            });

            if (res.ok) {
                setMessages([]);
                setShowClearModal(false);
                setErrorMsg(null);
            } else {
                const data = await res.json();
                setErrorMsg(data.message || 'Gagal membersihkan riwayat percakapan.');
            }
        } catch {
            setErrorMsg('Terjadi kesalahan jaringan saat membersihkan riwayat.');
        } finally {
            setClearing(false);
        }
    };

    const formatTime = (isoString: string) => {
        try {
            const date = new Date(isoString);
            return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        } catch {
            return '';
        }
    };

    return (
        <DashboardLayout title="Tanya Agen" description="Asisten Interaktif Forum Kancah Teknologi Pembangunan SMKN 1 Cimahi (FKTP)">
            <Head title="Tanya Agen - FKTP SMKN 1 Cimahi" />

            <div className="flex flex-col h-[calc(100dvh-160px)] sm:h-[calc(100vh-170px)] min-h-[460px] sm:min-h-[540px] max-w-5xl mx-auto w-full bg-[var(--surface)] rounded-[4px] border border-[var(--border)] overflow-hidden">
                {/* Header Chat */}
                <div className="px-6 py-4 bg-[#0A1128] dark:bg-[#070D1F] border-b border-[#1F2B52] text-white flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-[4px] bg-[#1E3A8A] flex items-center justify-center border border-[#39FF88]/40 text-[#39FF88]">
                            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                        </div>
                        <div>
                            <div className="flex items-center gap-2">
                                <h1 className="font-serif font-semibold text-xl leading-tight text-white">Tanya Agen</h1>
                                <span className="text-[10px] font-semibold uppercase px-2 py-0.5 rounded-[4px] bg-[#0E1733] text-[#39FF88] border border-[#1F2B52] tracking-[0.08em]">
                                    {userRole}
                                </span>
                            </div>
                            <p className="text-xs text-[#98A4C4]">Asisten Cerdas FKTP SMKN 1 Cimahi terpersonalisasi untuk peran Anda</p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        {/* Badge Sisa Jatah */}
                        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#0E1733] border border-[#1F2B52] text-xs font-medium text-[#EDF1FA]">
                            <span className="w-2 h-2 rounded-[2px] bg-[#39FF88]" />
                            <span>
                                {userRole === 'admin'
                                    ? 'Akses Tanpa Batas'
                                    : `Sisa Jatah: ${sisaJatah} chat hari ini`}
                            </span>
                        </div>

                        {/* Tombol Bersihkan Riwayat */}
                        {messages.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setShowClearModal(true)}
                                className="px-3 py-1.5 rounded-[4px] bg-[#0E1733] hover:border-[#39FF88] text-white text-xs font-semibold border border-[#1F2B52] transition-colors flex items-center gap-1.5"
                                title="Bersihkan riwayat percakapan"
                            >
                                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                </svg>
                                <span className="hidden md:inline">Bersihkan</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Banner Peringatan Kuota / Error */}
                {errorMsg && (
                    <div className="px-6 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200 text-xs flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <svg className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                            <span>{errorMsg}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => setErrorMsg(null)}
                            className="font-bold ml-4"
                        >
                            &times;
                        </button>
                    </div>
                )}

                {/* Area Riwayat Pesan */}
                <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4 bg-[var(--bg)]">
                    {messages.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto py-8">
                            <div className="w-14 h-14 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-[var(--btn-primary)] flex items-center justify-center mb-4">
                                <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.8" d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                                </svg>
                            </div>
                            <h2 className="font-serif text-2xl font-semibold text-[var(--text)] mb-2">{roleInfo.title}</h2>
                            <p className="text-sm text-[var(--text-secondary)] mb-6 leading-relaxed">{roleInfo.desc}</p>

                            <div className="w-full space-y-2 text-left">
                                <p className="text-[11px] font-semibold text-[var(--text-secondary)] uppercase tracking-[0.08em] mb-2 text-center">
                                    Coba pertanyaan berikut:
                                </p>
                                {roleInfo.suggestions.map((suggestion, idx) => (
                                    <button
                                        key={idx}
                                        type="button"
                                        onClick={() => {
                                            setInputPesan(suggestion);
                                            textareaRef.current?.focus();
                                        }}
                                        className="w-full p-3 rounded-[4px] bg-[var(--surface)] hover:border-[var(--btn-primary)] border border-[var(--border)] text-xs text-[var(--text)] font-medium transition-colors flex items-center justify-between group"
                                    >
                                        <span>"{suggestion}"</span>
                                        <svg className="w-4 h-4 text-[var(--text-secondary)] group-hover:text-[var(--btn-primary)] shrink-0 ml-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                                        </svg>
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        messages.map((item, index) => {
                            const isUser = item.peran_pengirim === 'user';
                            return (
                                <div
                                    key={item.id || index}
                                    className={`flex items-start gap-2.5 ${isUser ? 'justify-end' : 'justify-start'}`}
                                >
                                    {!isUser && (
                                        <div className="w-8 h-8 rounded-[4px] bg-[#0A1128] border border-[#1F2B52] text-[#39FF88] flex items-center justify-center shrink-0 mt-1 font-semibold text-xs">
                                            AI
                                        </div>
                                    )}

                                    <div
                                        className={`max-w-[85%] sm:max-w-[75%] rounded-[4px] px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                                            isUser
                                                ? 'bg-[var(--btn-primary)] text-[var(--btn-primary-text)]'
                                                : 'bg-[var(--surface)] text-[var(--text)] border border-[var(--border)]'
                                        }`}
                                    >
                                        <div>{item.pesan}</div>
                                        <div
                                            className={`text-[10px] mt-1.5 text-right select-none ${
                                                isUser ? 'opacity-75' : 'text-[var(--text-secondary)]'
                                            }`}
                                        >
                                            {formatTime(item.created_at)}
                                        </div>
                                    </div>

                                    {isUser && (
                                        <div className="w-8 h-8 rounded-[4px] bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] flex items-center justify-center shrink-0 mt-1 font-semibold text-xs uppercase">
                                            {userName.substring(0, 2)}
                                        </div>
                                    )}
                                </div>
                            );
                        })
                    )}

                    {/* Indikator Mengetik saat loading */}
                    {loading && (
                        <div className="flex items-start gap-2.5 justify-start">
                            <div className="w-8 h-8 rounded-[4px] bg-[#0A1128] border border-[#1F2B52] text-[#39FF88] flex items-center justify-center shrink-0 mt-1 font-semibold text-xs">
                                AI
                            </div>
                            <div className="bg-[var(--surface)] text-[var(--text-secondary)] border border-[var(--border)] rounded-[4px] px-4 py-3 text-sm flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-bounce" />
                                <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-bounce [animation-delay:0.2s]" />
                                <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-bounce [animation-delay:0.4s]" />
                                <span className="text-xs ml-1.5 font-medium">Agen sedang berpikir...</span>
                            </div>
                        </div>
                    )}

                    <div ref={chatEndRef} />
                </div>

                {/* Input Pesan di Bawah */}
                <div className="p-3 sm:p-4 bg-[var(--surface)] border-t border-[var(--border)]">
                    <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                        <div className="flex-1 relative rounded-[4px] bg-[var(--bg)] border border-[var(--border)] focus-within:border-[var(--btn-primary)] transition-colors">
                            <textarea
                                ref={textareaRef}
                                rows={2}
                                value={inputPesan}
                                onChange={(e) => setInputPesan(e.target.value)}
                                onKeyDown={handleKeyDown}
                                disabled={loading}
                                placeholder="Ketik pertanyaan atau permintaan Anda di sini... (Enter untuk kirim, Shift+Enter baris baru)"
                                className="w-full px-4 py-2.5 bg-transparent border-0 focus:ring-0 focus:outline-none text-sm text-[var(--text)] placeholder:text-[var(--text-secondary)] resize-none max-h-32"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={loading || !inputPesan.trim()}
                            className="editorial-btn-primary p-3 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center shrink-0"
                            title="Kirim Pesan"
                        >
                            <svg className="w-5 h-5 rotate-90" fill="currentColor" viewBox="0 0 20 20">
                                <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                            </svg>
                        </button>
                    </form>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-[var(--text-secondary)] px-1">
                        <span>Tekan <kbd className="px-1.5 py-0.5 rounded-[4px] bg-[var(--bg)] border border-[var(--border)] text-[var(--text)]">Enter</kbd> untuk kirim</span>
                        <span className="sm:hidden">
                            {userRole === 'admin' ? 'Admin (Unlimited)' : `Sisa: ${sisaJatah} chat`}
                        </span>
                    </div>
                </div>
            </div>

            {/* Modal Konfirmasi Bersihkan Riwayat */}
            {showClearModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0A1128]/70">
                    <div className="bg-[var(--surface)] rounded-[4px] p-6 max-w-sm w-full border border-[var(--border)] space-y-4">
                        <div className="w-12 h-12 rounded-[4px] bg-red-50 dark:bg-red-950/40 text-red-600 dark:text-red-400 border border-red-600/30 flex items-center justify-center mx-auto">
                            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                        </div>
                        <div className="text-center">
                            <h3 className="font-serif text-xl font-semibold text-[var(--text)]">Bersihkan Riwayat Chat?</h3>
                            <p className="text-xs text-[var(--text-secondary)] mt-1">
                                Semua percakapan Anda dengan Agen akan dihapus permanen. Tindakan ini tidak dapat dibatalkan.
                            </p>
                        </div>
                        <div className="flex gap-2 pt-2">
                            <button
                                type="button"
                                onClick={() => setShowClearModal(false)}
                                disabled={clearing}
                                className="editorial-btn-secondary flex-1 py-2 px-4 text-xs font-semibold"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleClearHistory}
                                disabled={clearing}
                                className="flex-1 py-2 px-4 rounded-[4px] bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors"
                            >
                                {clearing ? 'Membersihkan...' : 'Ya, Bersihkan'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </DashboardLayout>
    );
}

