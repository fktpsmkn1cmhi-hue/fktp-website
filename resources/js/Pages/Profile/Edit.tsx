import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PageProps } from '@/types';
import { Head, Link, usePage } from '@inertiajs/react';
import DeleteUserForm from './Partials/DeleteUserForm';
import UpdatePasswordForm from './Partials/UpdatePasswordForm';
import UpdateProfileInformationForm from './Partials/UpdateProfileInformationForm';

export default function Edit({
    mustVerifyEmail,
    status,
}: PageProps<{ mustVerifyEmail: boolean; status?: string }>) {
    const user = usePage<PageProps>().props.auth?.user;

    return (
        <AuthenticatedLayout
            header={
                <h2 className="text-xl font-semibold leading-tight text-gray-800">
                    Profile
                </h2>
            }
        >
            <Head title="Profile" />

            <div className="py-12">
                <div className="mx-auto max-w-7xl space-y-6 sm:px-6 lg:px-8">
                    {user && user.role !== 'mentor' && (
                        <div className="bg-white p-4 shadow sm:rounded-lg sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-l-4 border-blue-700">
                            <div>
                                <h3 className="text-base font-semibold text-gray-900">
                                    Edit Data Diri, Keahlian &amp; Upload Portofolio
                                </h3>
                                <p className="text-sm text-gray-600 mt-0.5">
                                    Unggah portofolio (PDF, gambar, video maks 1 menit, atau tautan), ubah foto, keahlian, dan pengalaman Anda.
                                </p>
                            </div>
                            <Link
                                href={`/profil/${user.id}?edit=1`}
                                className="inline-flex items-center justify-center px-4 py-2.5 rounded-md bg-blue-800 text-white text-xs font-semibold uppercase tracking-wider hover:bg-blue-900 transition-colors shrink-0"
                            >
                                Kelola Profil &amp; Portofolio &rarr;
                            </Link>
                        </div>
                    )}

                    <div className="bg-white p-4 shadow sm:rounded-lg sm:p-8">
                        <UpdateProfileInformationForm
                            mustVerifyEmail={mustVerifyEmail}
                            status={status}
                            className="max-w-xl"
                        />
                    </div>

                    <div className="bg-white p-4 shadow sm:rounded-lg sm:p-8">
                        <UpdatePasswordForm className="max-w-xl" />
                    </div>

                    <div className="bg-white p-4 shadow sm:rounded-lg sm:p-8">
                        <DeleteUserForm className="max-w-xl" />
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
