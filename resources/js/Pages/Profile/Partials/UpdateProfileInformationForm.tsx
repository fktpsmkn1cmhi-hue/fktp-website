import InputError from '@/Components/InputError';
import InputLabel from '@/Components/InputLabel';
import PrimaryButton from '@/Components/PrimaryButton';
import TextInput from '@/Components/TextInput';
import { Transition } from '@headlessui/react';
import { Link, useForm, usePage } from '@inertiajs/react';
import { ChangeEvent, FormEventHandler, useState } from 'react';

export default function UpdateProfileInformation({
    mustVerifyEmail,
    status,
    className = '',
}: {
    mustVerifyEmail: boolean;
    status?: string;
    className?: string;
}) {
    const user = usePage().props.auth.user;
    const [photoPreview, setPhotoPreview] = useState<string | null>(user?.avatar_url || null);

    const { data, setData, post, errors, processing, recentlySuccessful } = useForm<{
        _method: string;
        name: string;
        email: string;
        foto: File | null;
        hapus_foto: boolean;
        current_password: string;
    }>({
        _method: 'patch',
        name: user?.name || '',
        email: user?.email || '',
        foto: null,
        hapus_foto: false,
        current_password: '',
    });

    const handlePhotoChange = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] ?? null;
        setData((prev) => ({ ...prev, foto: file, hapus_foto: false }));
        if (file) {
            setPhotoPreview(URL.createObjectURL(file));
        }
    };

    const submit: FormEventHandler = (e) => {
        e.preventDefault();

        post(route('profile.update'), {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                setData((prev) => ({ ...prev, foto: null, hapus_foto: false, current_password: '' }));
            },
        });
    };

    return (
        <section className={className}>
            <header>
                <h2 className="text-lg font-medium text-gray-900">
                    Informasi Profil &amp; Foto
                </h2>

                <p className="mt-1 text-sm text-gray-600">
                    Perbarui foto profil, nama akun, dan alamat email Anda.
                </p>
            </header>

            <form onSubmit={submit} className="mt-6 space-y-6">
                <div>
                    <InputLabel htmlFor="foto" value="Foto Profil (JPG/PNG/WEBP, maks 5 MB)" />
                    <div className="mt-2 flex items-center gap-4">
                        <div className="w-20 h-20 rounded-lg overflow-hidden border border-gray-300 bg-gray-100 flex items-center justify-center shrink-0">
                            {photoPreview ? (
                                <img
                                    src={photoPreview}
                                    alt={data.name || 'Foto profil'}
                                    className="w-full h-full object-cover object-top"
                                />
                            ) : (
                                <span className="text-xs font-semibold text-gray-500">
                                    {(data.name || 'U').slice(0, 2).toUpperCase()}
                                </span>
                            )}
                        </div>
                        <div className="flex-1 space-y-2">
                            <input
                                id="foto"
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handlePhotoChange}
                                className="block w-full text-xs text-gray-600 file:mr-3 file:py-2 file:px-3 file:rounded-md file:border file:border-gray-300 file:bg-white file:text-gray-700 hover:file:bg-gray-50"
                            />
                            {photoPreview && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        setData((prev) => ({ ...prev, foto: null, hapus_foto: true }));
                                        setPhotoPreview(null);
                                    }}
                                    className="text-xs font-semibold text-red-600 hover:underline"
                                >
                                    Hapus Foto
                                </button>
                            )}
                        </div>
                    </div>
                    <InputError className="mt-2" message={errors.foto} />
                </div>

                <div>
                    <InputLabel htmlFor="name" value="Nama Lengkap" />

                    <TextInput
                        id="name"
                        className="mt-1 block w-full"
                        value={data.name}
                        onChange={(e) => setData('name', e.target.value)}
                        required
                        isFocused
                        autoComplete="name"
                    />

                    <InputError className="mt-2" message={errors.name} />
                </div>

                <div>
                    <InputLabel htmlFor="email" value="Email" />

                    <TextInput
                        id="email"
                        type="email"
                        className="mt-1 block w-full"
                        value={data.email}
                        onChange={(e) => setData('email', e.target.value)}
                        required
                        autoComplete="username"
                    />

                    <InputError className="mt-2" message={errors.email} />
                </div>

                <div className="pt-2 border-t border-gray-200">
                    <InputLabel htmlFor="profile_current_password" value="Konfirmasi Kata Sandi Saat Ini *" />

                    <TextInput
                        id="profile_current_password"
                        type="password"
                        className="mt-1 block w-full"
                        value={data.current_password}
                        onChange={(e) => setData('current_password', e.target.value)}
                        required
                        autoComplete="current-password"
                        placeholder="Masukkan kata sandi saat ini untuk menyimpan perubahan"
                    />

                    <p className="mt-1 text-xs text-gray-500">
                        Demi keamanan akun, perubahan foto, nama, atau email memerlukan konfirmasi kata sandi Anda saat ini.
                    </p>

                    <InputError className="mt-2" message={errors.current_password} />
                </div>

                {mustVerifyEmail && user?.email_verified_at === null && (
                    <div>
                        <p className="mt-2 text-sm text-gray-800">
                            Email Anda belum terverifikasi.
                            <Link
                                href={route('verification.send')}
                                method="post"
                                as="button"
                                className="rounded-md text-sm text-gray-600 underline hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2"
                            >
                                Kirim ulang email verifikasi.
                            </Link>
                        </p>

                        {status === 'verification-link-sent' && (
                            <div className="mt-2 text-sm font-medium text-green-600">
                                Tautan verifikasi baru telah dikirim ke email Anda.
                            </div>
                        )}
                    </div>
                )}

                <div className="flex items-center gap-4">
                    <PrimaryButton disabled={processing}>Simpan</PrimaryButton>

                    <Transition
                        show={recentlySuccessful}
                        enter="transition ease-in-out"
                        enterFrom="opacity-0"
                        leave="transition ease-in-out"
                        leaveTo="opacity-0"
                    >
                        <p className="text-sm text-gray-600">
                            Tersimpan.
                        </p>
                    </Transition>
                </div>
            </form>
        </section>
    );
}
