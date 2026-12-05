<?php

namespace App\Http\Controllers\Public;

use App\Enums\StatusPendaftaran;
use App\Http\Controllers\Controller;
use App\Models\Angkatan;
use App\Models\Jurusan;
use App\Models\PendaftaranCalonAnggota;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class PendaftaranAnggotaController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('Public/Pendaftaran/Index', [
            'jurusanOptions' => Jurusan::options()->values(),
            'angkatanOptions' => Angkatan::options()->values(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'nama_lengkap' => ['required', 'string', 'min:3', 'max:150'],
            'no_hp' => ['required', 'string', 'max:20', 'regex:/^(\+62|62|0)8[0-9]{7,12}$/'],
            'email' => ['nullable', 'email:rfc,filter', 'max:150'],
            'angkatan_sekolah' => ['required', 'integer', 'min:51', 'max:999'],
            'kelas' => ['nullable', 'string', 'max:50'],
            'jurusan' => ['required', 'string', 'max:120'],
            'alasan_gabung' => ['required', 'string', 'min:10', 'max:2000'],
        ], [
            'nama_lengkap.required' => 'Nama lengkap wajib diisi.',
            'nama_lengkap.min' => 'Nama lengkap minimal 3 karakter.',
            'nama_lengkap.max' => 'Nama lengkap maksimal 150 karakter.',
            'no_hp.required' => 'Nomor WhatsApp aktif wajib diisi.',
            'no_hp.max' => 'Nomor WhatsApp maksimal 20 karakter.',
            'no_hp.regex' => 'Format nomor WhatsApp tidak valid (contoh: 081234567890 atau +6281234567890).',
            'email.email' => 'Format alamat email tidak valid.',
            'email.max' => 'Alamat email maksimal 150 karakter.',
            'angkatan_sekolah.required' => 'Angkatan sekolah wajib dipilih.',
            'angkatan_sekolah.integer' => 'Angkatan sekolah tidak valid.',
            'angkatan_sekolah.min' => 'Angkatan sekolah dimulai dari 51.',
            'jurusan.required' => 'Jurusan wajib dipilih.',
            'jurusan.max' => 'Jurusan maksimal 120 karakter.',
            'alasan_gabung.required' => 'Alasan dan minat bergabung wajib diisi.',
            'alasan_gabung.min' => 'Alasan bergabung minimal 10 karakter.',
            'alasan_gabung.max' => 'Alasan bergabung maksimal 2000 karakter.',
        ]);

        $email = ! empty($validated['email']) ? strtolower(trim($validated['email'])) : ($request->user()?->email ? strtolower(trim($request->user()->email)) : null);
        $noHp = trim($validated['no_hp']);

        // Cek data ganda pada pendaftar yang masih menunggu/diterima dan akun aktif
        $duplicatePhone = PendaftaranCalonAnggota::where('no_hp', $noHp)
            ->whereIn('status', [StatusPendaftaran::MenungguKonfirmasi->value, StatusPendaftaran::Diterima->value])
            ->exists();

        if ($duplicatePhone) {
            return back()
                ->withInput()
                ->withErrors(['no_hp' => 'Nomor WhatsApp ini sudah terdaftar sebelumnya.']);
        }

        if ($email) {
            $duplicateEmailUser = User::where('email', $email)
                ->when($request->user(), fn ($q, $u) => $q->where('id', '!=', $u->id))
                ->exists();
            $duplicateEmailReg = PendaftaranCalonAnggota::where('email', $email)
                ->whereIn('status', [StatusPendaftaran::MenungguKonfirmasi->value, StatusPendaftaran::Diterima->value])
                ->exists();

            if ($duplicateEmailUser || $duplicateEmailReg) {
                return back()
                    ->withInput()
                    ->withErrors(['email' => 'Alamat email ini sudah terdaftar di sistem FKTP.']);
            }
        }

        PendaftaranCalonAnggota::create([
            'nama_lengkap' => strip_tags(trim($validated['nama_lengkap'])),
            'no_hp' => $noHp,
            'email' => $email,
            'kelas' => ! empty($validated['kelas']) ? strip_tags(trim($validated['kelas'])) : '-',
            'jurusan' => isset($validated['jurusan']) ? strip_tags(trim($validated['jurusan'])) : null,
            'angkatan_sekolah' => (int) $validated['angkatan_sekolah'],
            'alasan_gabung' => strip_tags(trim($validated['alasan_gabung'])),
            'username_otomatis' => null,
            'password_otomatis' => null,
            'user_id' => null,
            'status' => StatusPendaftaran::MenungguKonfirmasi,
        ]);

        return redirect()->route('pendaftaran.index')->with(
            'success',
            'Formulir pendaftaran Anda berhasil terkirim! Data Anda sedang diverifikasi oleh Pengurus/Admin FKTP. Akun anggota aktif akan otomatis terhubung setelah pendaftaran Anda disetujui/diterima.'
        );
    }
}
