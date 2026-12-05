import { useState, useEffect, useRef } from 'react';
import { router } from '@inertiajs/react';
import {
    AlertCircle,
    Bell,
    BellOff,
    BookOpen,
    Calendar,
    FileText,
    ImageIcon,
    Newspaper,
    UserPlus,
} from '@/Components/Icons';

interface NotifikasiItem {
    id: number;
    judul: string;
    pesan: string;
    tipe: string;
    url: string | null;
    is_read: boolean;
    created_at: string;
}

export default function NotificationBell() {
    const [isOpen, setIsOpen] = useState(false);
    const [notifications, setNotifications] = useState<NotifikasiItem[]>([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const dropdownRef = useRef<HTMLDivElement>(null);

    const fetchNotifications = async () => {
        try {
            const res = await fetch('/dashboard/notifications', {
                headers: {
                    Accept: 'application/json',
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            if (res.ok) {
                const data = await res.json();
                setNotifications(data.notifikasi || []);
                setUnreadCount(data.unread_count || 0);
            }
        } catch {
            // Silently ignore network failures
        }
    };

    useEffect(() => {
        fetchNotifications();
        const interval = setInterval(fetchNotifications, 45000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const handleMarkAllRead = async () => {
        setIsLoading(true);
        try {
            const csrfToken = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '';
            const res = await fetch('/dashboard/notifications/mark-all-read', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    Accept: 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                    'X-Requested-With': 'XMLHttpRequest',
                },
            });
            if (res.ok) {
                setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
                setUnreadCount(0);
            }
        } catch {
            // Error handling
        } finally {
            setIsLoading(false);
        }
    };

    const handleClickItem = async (item: NotifikasiItem) => {
        if (!item.is_read) {
            try {
                const csrfToken = (document.querySelector('meta[name="csrf-token"]') as HTMLMetaElement)?.content || '';
                await fetch(`/dashboard/notifications/${item.id}/read`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        Accept: 'application/json',
                        'X-CSRF-TOKEN': csrfToken,
                        'X-Requested-With': 'XMLHttpRequest',
                    },
                });
                setNotifications((prev) =>
                    prev.map((n) => (n.id === item.id ? { ...n, is_read: true } : n))
                );
                setUnreadCount((prev) => Math.max(0, prev - 1));
            } catch {
                // Silently ignore
            }
        }

        setIsOpen(false);
        if (item.url) {
            router.visit(item.url);
        }
    };

    const renderIcon = (tipe: string) => {
        switch (tipe) {
            case 'laporan':
                return <FileText size={16} />;
            case 'materi':
                return <BookOpen size={16} />;
            case 'dokumentasi':
                return <ImageIcon size={16} />;
            case 'berita':
                return <Newspaper size={16} />;
            case 'kegiatan':
                return <Calendar size={16} />;
            case 'user':
                return <UserPlus size={16} />;
            case 'warning':
                return <AlertCircle size={16} />;
            default:
                return <Bell size={16} />;
        }
    };

    const formatRelativeTime = (dateStr: string) => {
        try {
            const date = new Date(dateStr);
            const now = new Date();
            const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

            if (diffInSeconds < 60) return 'Baru saja';
            if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)}m lalu`;
            if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)}j lalu`;
            return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
        } catch {
            return '';
        }
    };

    return (
        <div className="relative" ref={dropdownRef}>
            <button
                type="button"
                onClick={() => {
                    setIsOpen(!isOpen);
                    if (!isOpen) fetchNotifications();
                }}
                className={`relative shrink-0 w-9 h-9 rounded-[4px] border flex items-center justify-center transition-colors ${
                    isOpen
                        ? 'bg-[var(--surface-alt)] border-[var(--btn-primary)] text-[var(--btn-primary)]'
                        : 'bg-[var(--surface)] border-[var(--border)] text-[var(--text)] hover:border-[var(--btn-primary)]'
                }`}
                title="Notifikasi Sistem"
                aria-label="Notifikasi Sistem"
            >
                <Bell size={17} />
                {unreadCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 bg-[var(--accent)] text-white dark:text-[#070D1F] font-mono text-[10px] font-bold rounded-[4px] flex items-center justify-center">
                        {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                )}
            </button>

            {isOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[var(--surface)] rounded-[4px] border border-[var(--border)] shadow-lg py-2 z-50">
                    <div className="flex items-center justify-between px-4 py-2.5 border-b border-[var(--border)]">
                        <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] uppercase tracking-[0.12em] font-semibold text-[var(--text)]">
                                Notifikasi
                            </span>
                            {unreadCount > 0 && (
                                <span className="px-2 py-0.5 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] text-[var(--btn-primary)] font-mono text-[10px] font-semibold">
                                    {unreadCount} baru
                                </span>
                            )}
                        </div>
                        {unreadCount > 0 && (
                            <button
                                type="button"
                                onClick={handleMarkAllRead}
                                disabled={isLoading}
                                className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--btn-primary)] hover:underline disabled:opacity-50"
                            >
                                Tandai Dibaca
                            </button>
                        )}
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-[var(--border)]">
                        {notifications.length === 0 ? (
                            <div className="p-8 text-center">
                                <div className="w-10 h-10 mx-auto rounded-[4px] border border-[var(--border)] bg-[var(--surface-alt)] flex items-center justify-center text-[var(--text-secondary)] mb-2">
                                    <BellOff size={18} />
                                </div>
                                <div className="text-xs font-semibold text-[var(--text)]">Belum Ada Notifikasi</div>
                                <div className="text-[11px] text-[var(--text-secondary)] mt-1">
                                    Aktivitas baru pengurus atau anggota akan tampil di sini.
                                </div>
                            </div>
                        ) : (
                            notifications.map((item) => (
                                <button
                                    key={item.id}
                                    type="button"
                                    onClick={() => handleClickItem(item)}
                                    className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-[var(--surface-alt)] transition-colors ${
                                        !item.is_read ? 'bg-[var(--surface-alt)]/50' : ''
                                    }`}
                                >
                                    <div
                                        className={`w-8 h-8 rounded-[4px] border flex items-center justify-center shrink-0 mt-0.5 ${
                                            !item.is_read
                                                ? 'border-[var(--btn-primary)] bg-[var(--surface)] text-[var(--btn-primary)]'
                                                : 'border-[var(--border)] bg-[var(--bg)] text-[var(--text-secondary)]'
                                        }`}
                                    >
                                        {renderIcon(item.tipe)}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="text-xs font-semibold text-[var(--text)] truncate">
                                                {item.judul}
                                            </div>
                                            <span className="font-mono text-[10px] text-[var(--text-secondary)] shrink-0">
                                                {formatRelativeTime(item.created_at)}
                                            </span>
                                        </div>
                                        <p className="text-[12px] text-[var(--text-secondary)] mt-0.5 line-clamp-2 leading-relaxed">
                                            {item.pesan}
                                        </p>
                                    </div>
                                    {!item.is_read && (
                                        <span className="w-2 h-2 rounded-[2px] bg-[var(--accent)] shrink-0 mt-2" />
                                    )}
                                </button>
                            ))
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
