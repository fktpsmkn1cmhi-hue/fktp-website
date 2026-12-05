import { ChangeEvent, DragEvent, useEffect, useRef, useState } from 'react';
import { FileText, ImageIcon, X } from '@/Components/Icons';

interface DropzoneUploadProps {
    id?: string;
    label: string;
    accept: string;
    hint?: string;
    file: File | null;
    onFileChange: (file: File | null) => void;
    progress?: number | null;
    error?: string;
}

export default function DropzoneUpload({
    id,
    label,
    accept,
    hint,
    file,
    onFileChange,
    progress,
    error,
}: DropzoneUploadProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const [dragging, setDragging] = useState(false);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);

    useEffect(() => {
        if (!file || !file.type.startsWith('image/')) {
            setPreviewUrl(null);
            return;
        }
        const url = URL.createObjectURL(file);
        setPreviewUrl(url);
        return () => URL.revokeObjectURL(url);
    }, [file]);

    const handleDrop = (e: DragEvent<HTMLDivElement>) => {
        e.preventDefault();
        setDragging(false);
        const dropped = e.dataTransfer.files?.[0];
        if (dropped) {
            onFileChange(dropped);
        }
    };

    const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
        onFileChange(e.target.files?.[0] ?? null);
    };

    const formatSize = (bytes: number) => {
        if (bytes < 1024) return `${bytes} B`;
        if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
        return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
    };

    return (
        <div>
            <label
                htmlFor={id}
                className="block text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-secondary)] mb-1.5"
            >
                {label}
            </label>

            <div
                role="button"
                tabIndex={0}
                onClick={() => inputRef.current?.click()}
                onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        inputRef.current?.click();
                    }
                }}
                onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={handleDrop}
                className={`rounded-[4px] border border-dashed p-4 transition-all duration-200 cursor-pointer ${
                    dragging
                        ? 'border-[var(--btn-primary)] bg-[var(--surface-alt)] scale-[1.005]'
                        : error
                          ? 'border-red-500 bg-[var(--bg)]'
                          : 'border-[var(--border)] bg-[var(--bg)] hover:border-[var(--btn-primary)]'
                }`}
            >
                <input
                    ref={inputRef}
                    id={id}
                    type="file"
                    accept={accept}
                    onChange={handleChange}
                    className="hidden"
                />

                {file ? (
                    <div className="flex items-center gap-3">
                        {previewUrl ? (
                            <img
                                src={previewUrl}
                                alt={file.name}
                                className="w-12 h-12 rounded-[4px] object-cover border border-[var(--border)] shrink-0"
                            />
                        ) : (
                            <div className="w-12 h-12 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border)] flex items-center justify-center text-[var(--btn-primary)] shrink-0">
                                <FileText size={20} />
                            </div>
                        )}
                        <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold text-[var(--text)] truncate">{file.name}</p>
                            <p className="text-[11px] text-[var(--text-secondary)]">{formatSize(file.size)}</p>
                        </div>
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onFileChange(null);
                                if (inputRef.current) inputRef.current.value = '';
                            }}
                            aria-label="Hapus berkas"
                            className="w-7 h-7 rounded-[4px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-red-500 flex items-center justify-center transition-colors"
                        >
                            <X size={14} />
                        </button>
                    </div>
                ) : (
                    <div className="flex flex-col items-center justify-center text-center py-2 gap-1">
                        <ImageIcon size={20} className="text-[var(--text-secondary)]" />
                        <p className="text-xs text-[var(--text)] font-medium">
                            Seret berkas ke sini atau <span className="text-[var(--btn-primary)] underline">pilih file</span>
                        </p>
                        {hint && <p className="text-[11px] text-[var(--text-secondary)]">{hint}</p>}
                    </div>
                )}

                {typeof progress === 'number' && progress > 0 && progress < 100 && (
                    <div className="mt-3 space-y-1">
                        <div className="flex justify-between text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--btn-primary)]">
                            <span>Mengunggah...</span>
                            <span>{progress}%</span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[var(--surface-alt)] overflow-hidden">
                            <div
                                className="h-full bg-[var(--btn-primary)] transition-all duration-200"
                                style={{ width: `${progress}%` }}
                            />
                        </div>
                    </div>
                )}
            </div>

            {error && <p className="text-xs text-red-500 mt-1">{error}</p>}
        </div>
    );
}
