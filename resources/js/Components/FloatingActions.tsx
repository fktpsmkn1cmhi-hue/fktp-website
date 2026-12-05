import { useState } from 'react';
import FaqModal from './FaqModal';
import { HelpCircle, MessageSquare } from '@/Components/Icons';

export default function FloatingActions() {
    const [faqOpen, setFaqOpen] = useState(false);

    return (
        <>
            {/* Compact bottom-left/bottom-right bar with safe clearance so it never covers stat cards */}
            <aside
                aria-label="Bantuan Cepat"
                className="fixed bottom-4 right-4 z-30 flex items-center gap-2"
            >
                <button
                    type="button"
                    onClick={() => setFaqOpen(true)}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-[4px] bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--btn-primary)] transition-colors duration-200 text-[11px] font-semibold uppercase tracking-[0.08em] shadow-sm"
                    aria-label="Buka Tanya Jawab (FAQ)"
                >
                    <HelpCircle size={14} className="text-[var(--btn-primary)]" />
                    <span>FAQ</span>
                </button>

                <a
                    href="https://api.whatsapp.com/send?phone=6283876509110&text=Halo%20Admin%20FKTP%20SMKN%201%20Cimahi,%20saya%20ingin%20bertanya%20seputar%20organisasi%20ekskul."
                    target="_blank"
                    rel="noreferrer"
                    className="editorial-btn-primary h-9 px-3 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] shadow-sm"
                    aria-label="Bantuan WhatsApp dan Kontak Cepat"
                >
                    <MessageSquare size={14} />
                    <span className="hidden sm:inline">Chat</span>
                </a>
            </aside>

            <FaqModal isOpen={faqOpen} onClose={() => setFaqOpen(false)} />
        </>
    );
}
