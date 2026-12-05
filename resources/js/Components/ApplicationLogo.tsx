import { ImgHTMLAttributes } from 'react';

export default function ApplicationLogo({
    className = 'h-10 w-auto',
    ...props
}: ImgHTMLAttributes<HTMLImageElement>) {
    return (
        <img
            src="/images/logo-fktp.jpg"
            alt="Logo FKTP SMKN 1 Cimahi"
            className={`object-contain rounded-[4px] bg-white px-1 py-0.5 ${className}`}
            {...props}
        />
    );
}
