<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <meta name="csrf-token" content="{{ csrf_token() }}">

        <title inertia>{{ config('app.name', 'FKTP SMKN 1 Cimahi') }}</title>
        <link rel="icon" type="image/jpeg" href="/images/logo-fktp.jpg">

        <!-- Script Deteksi Tema (Default Light Mode, Anti-FOUC) -->
        <script>
            (function() {
                try {
                    var theme = localStorage.getItem('fktp_theme');
                    if (theme === 'dark') {
                        document.documentElement.classList.add('dark');
                    } else {
                        document.documentElement.classList.remove('dark');
                    }
                } catch (e) {}
            })();
        </script>

        <!-- Google Fonts: Cormorant Garamond (Judul), Manrope (Isi & Label) -->
        <link rel="preconnect" href="https://fonts.googleapis.com">
        <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
        <link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500;1,600&family=Manrope:wght@400;500;600;700&display=swap" rel="stylesheet">
        <link href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap" rel="stylesheet">

        <!-- Scripts -->
        @routes
        @viteReactRefresh
        @vite(['resources/js/app.tsx', "resources/js/Pages/{$page['component']}.tsx"])
        @inertiaHead
    </head>
    <body class="font-sans antialiased bg-[var(--bg)] text-[var(--text)] selection:bg-[#1E3A8A] selection:text-white dark:selection:bg-[#39FF88] dark:selection:text-[#070D1F]">
        @inertia
    </body>
</html>
