<?php

namespace App\Http\Controllers\Admin;

use App\Enums\Role;
use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class AdminMentorController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->query('search');
        $showTrash = $request->boolean('trash');

        $query = User::where('role', Role::Mentor)
            ->withCount('kegiatanBinaan');

        if ($showTrash) {
            $query->ownedTrash($request->user()->id)->latest('deleted_at');
        } else {
            $query->latest();
        }

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                    ->orWhere('username', 'like', "%{$search}%")
                    ->orWhere('email', 'like', "%{$search}%")
                    ->orWhere('no_hp', 'like', "%{$search}%");
            });
        }

        $mentors = $query->paginate(10)->withQueryString();
        $trashCount = User::ownedTrash($request->user()->id)->where('role', Role::Mentor)->count();

        $stats = [
            'total_mentor' => User::where('role', Role::Mentor)->count(),
            'aktif_bimbingan' => User::where('role', Role::Mentor)->has('kegiatanBinaan')->count(),
        ];

        return Inertia::render('Admin/Mentor/Index', [
            'mentors' => $mentors,
            'stats' => $stats,
            'filters' => [
                'search' => $search,
            ],
            'showTrash' => $showTrash,
            'trashCount' => $trashCount,
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:50', 'alpha_dash', 'unique:users,username'],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password' => ['required', 'string', 'min:6'],
            'no_hp' => ['nullable', 'string', 'max:25'],
        ], [
            'name.required' => 'Nama lengkap mentor wajib diisi.',
            'username.required' => 'Username wajib diisi.',
            'username.unique' => 'Username ini sudah digunakan, silakan pilih username lain.',
            'email.required' => 'Email wajib diisi.',
            'email.unique' => 'Alamat email ini sudah terdaftar.',
            'password.min' => 'Password minimal 6 karakter.',
        ]);

        $mentor = User::create([
            'name' => $validated['name'],
            'username' => strtolower(trim($validated['username'])),
            'email' => strtolower(trim($validated['email'])),
            'password' => Hash::make($validated['password']),
            'role' => Role::Mentor,
            'no_hp' => $validated['no_hp'] ?? null,
        ]);

        ActivityLogger::log(
            'Mentor',
            'tambah',
            "Mendaftarkan akun mentor baru: {$mentor->name} (@{$mentor->username})",
            $request->user()
        );

        return back()->with('success', "Mentor {$validated['name']} berhasil ditambahkan!");
    }

    public function update(Request $request, User $mentor): RedirectResponse
    {
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'username' => ['required', 'string', 'max:50', 'alpha_dash', 'unique:users,username,'.$mentor->id],
            'email' => ['required', 'string', 'email', 'max:255', 'unique:users,email,'.$mentor->id],
            'password' => ['nullable', 'string', 'min:6'],
            'no_hp' => ['nullable', 'string', 'max:25'],
        ]);

        $mentor->name = $validated['name'];
        $mentor->username = strtolower(trim($validated['username']));
        $mentor->email = strtolower(trim($validated['email']));
        $mentor->no_hp = $validated['no_hp'] ?? null;

        if (! empty($validated['password'])) {
            $mentor->password = Hash::make($validated['password']);
        }
        $mentor->save();

        ActivityLogger::log(
            'Mentor',
            'edit',
            "Memperbarui data mentor: {$mentor->name}",
            $request->user()
        );

        return back()->with('success', "Data mentor {$mentor->name} berhasil diperbarui!");
    }

    public function destroy(Request $request, User $mentor): RedirectResponse
    {
        $name = $mentor->name;
        $mentor->delete();

        ActivityLogger::log(
            'Mentor',
            'hapus_ke_tong_sampah',
            "Memindahkan mentor {$name} ke tong sampah.",
            $request->user()
        );

        return back()->with('success', "Mentor {$name} berhasil dipindahkan ke Tong Sampah.");
    }

    public function restore(Request $request, int $id): RedirectResponse
    {
        $mentor = User::ownedTrash($request->user()->id)->findOrFail($id);
        $name = $mentor->name;
        $mentor->restore();

        ActivityLogger::log(
            'Mentor',
            'pulihkan',
            "Memulihkan mentor {$name} dari tong sampah.",
            $request->user()
        );

        return back()->with('success', "Mentor {$name} berhasil dipulihkan!");
    }

    public function forceDelete(Request $request, int $id): RedirectResponse
    {
        $mentor = User::ownedTrash($request->user()->id)->findOrFail($id);
        $name = $mentor->name;
        $mentor->forceDelete();

        ActivityLogger::log(
            'Mentor',
            'hapus_permanen',
            "Menghapus permanen mentor {$name}.",
            $request->user()
        );

        return back()->with('success', "Mentor {$name} berhasil dihapus permanen.");
    }
}
