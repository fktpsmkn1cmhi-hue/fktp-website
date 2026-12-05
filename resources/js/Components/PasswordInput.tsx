import { forwardRef, InputHTMLAttributes, useState } from 'react';
import { Eye, EyeOff } from '@/Components/Icons';

interface PasswordInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
    containerClassName?: string;
}

const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(function PasswordInput(
    { className = '', containerClassName = '', ...props },
    ref
) {
    const [visible, setVisible] = useState(false);

    return (
        <div className={`relative ${containerClassName}`}>
            <input
                {...props}
                ref={ref}
                type={visible ? 'text' : 'password'}
                className={`${className} pr-10`}
            />
            <button
                type="button"
                onClick={() => setVisible((v) => !v)}
                aria-label={visible ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                title={visible ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                className="absolute inset-y-0 right-0 px-3 flex items-center text-[var(--text-secondary)] hover:text-[var(--text)] focus:outline-none"
                tabIndex={-1}
            >
                {visible ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
        </div>
    );
});

export default PasswordInput;
