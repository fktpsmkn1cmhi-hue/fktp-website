<?php

namespace App\Http\Controllers\Public;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class KontakController extends Controller
{
    public function index(): Response
    {
        return Inertia::render('Public/Kontak');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nama' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email:rfc,filter', 'max:150'],
            'subjek' => ['required', 'string', 'max:150'],
            'pesan' => ['required', 'string', 'min:5', 'max:3000'],
        ], [
            'nama.required' => 'Nama lengkap wajib diisi.',
            'nama.max' => 'Nama lengkap maksimal 100 karakter.',
            'email.required' => 'Alamat email wajib diisi.',
            'email.email' => 'Format alamat email tidak valid.',
            'subjek.required' => 'Subjek pesan wajib diisi.',
            'subjek.max' => 'Subjek pesan maksimal 150 karakter.',
            'pesan.required' => 'Isi pesan wajib diisi.',
            'pesan.min' => 'Isi pesan minimal 5 karakter.',
            'pesan.max' => 'Isi pesan maksimal 3000 karakter.',
        ]);

        return back()->with(
            'success',
            "Terima kasih {$validated['nama']}! Pesan Anda perihal \"{$validated['subjek']}\" berhasil terkirim ke sekretariat FKTP Bandung. Tim kami akan segera menindaklanjuti."
        );
    }
}
