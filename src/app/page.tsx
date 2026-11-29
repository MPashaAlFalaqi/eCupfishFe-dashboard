import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  CreditCard,
  Download,
  Gavel,
  Monitor,
  ShieldCheck,
  Smartphone,
  Sparkles,
} from "lucide-react";

const RELEASE_TAG_URL =
  "https://github.com/MPashaAlFalaqi/Ecupfish-mobile-flutter/releases/tag/v1.0.0";
const RELEASE_BASE =
  "https://github.com/MPashaAlFalaqi/Ecupfish-mobile-flutter/releases/download/v1.0.0";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Katalog & Deteksi Grade AI",
    desc: "Cari ikan cupang hias berkualitas lengkap dengan grade (A/B/C), kondisi kesehatan, foto, dan video asli.",
  },
  {
    icon: Gavel,
    title: "Lelang Live Real-Time",
    desc: "Ikuti sesi lelang langsung dengan pembaruan bid otomatis dan sistem pemenang transparan.",
  },
  {
    icon: CreditCard,
    title: "Pembayaran Aman Midtrans",
    desc: "Dukungan QRIS, Virtual Account, dan e-wallet dengan verifikasi status pembayaran otomatis.",
  },
  {
    icon: ShieldCheck,
    title: "Garansi DOA 24 Jam",
    desc: "Perlindungan pembeli lewat klaim garansi video unboxing apabila ikan bermasalah saat pengiriman.",
  },
];

const APK_VARIANTS = [
  {
    id: "arm64",
    title: "Android ARM64 (arm64-v8a)",
    badge: "Direkomendasikan • 64-bit",
    size: "22,8 MB",
    recommended: true,
    icon: Smartphone,
    description:
      "Pilihan utama untuk mayoritas smartphone Android modern keluaran 2018 ke atas (Samsung, Xiaomi, OPPO, vivo, Realme, Pixel, Infinix 64-bit).",
    buttonLabel: "Download APK (arm64-v8a)",
    href: `${RELEASE_BASE}/eCupFish-v1.0.0-arm64-v8a.apk`,
  },
  {
    id: "armv7",
    title: "Android ARMv7 (armeabi-v7a)",
    badge: "32-bit • Perangkat Lama",
    size: "20,5 MB",
    recommended: false,
    icon: Cpu,
    description:
      "Cocok untuk perangkat Android generasi lama berbasis 32-bit agar tetap ringan dan berjalan stabil di RAM terbatas.",
    buttonLabel: "Download APK (armeabi-v7a)",
    href: `${RELEASE_BASE}/eCupFish-v1.0.0-armeabi-v7a.apk`,
  },
  {
    id: "x86_64",
    title: "Android x86_64 (64-bit)",
    badge: "Emulator • Intel/AMD",
    size: "24,2 MB",
    recommended: false,
    icon: Monitor,
    description:
      "Khusus untuk tablet Android berprosesor Intel/AMD atau pengujian melalui Android Emulator di laptop/PC.",
    buttonLabel: "Download APK (x86_64)",
    href: `${RELEASE_BASE}/eCupFish-v1.0.0-x86_64.apk`,
  },
];

const INSTALL_STEPS = [
  {
    step: "01",
    title: "Pilih & Unduh APK",
    desc: "Klik tombol Download APK ARM64 (direkomendasikan) lalu tunggu proses unduhan file .apk selesai.",
  },
  {
    step: "02",
    title: "Buka File Hasil Unduhan",
    desc: "Ketuk file eCupFish-v1.0.0-*.apk dari notifikasi browser atau folder Download di HP Anda.",
  },
  {
    step: "03",
    title: "Izinkan Sumber Tidak Dikenal",
    desc: "Jika Android meminta izin instalasi, pilih Setelan lalu aktifkan 'Izinkan dari sumber ini'.",
  },
  {
    step: "04",
    title: "Install & Mulai Belanja",
    desc: "Ketuk Install, buka aplikasi eCupFish, lalu daftar atau masuk untuk mulai bertransaksi.",
  },
];

export default function Home() {
  return (
    <div className="min-h-screen bg-surface text-primary-950 flex flex-col">
      {/* Sticky Navbar */}
      <header className="sticky top-0 z-40 border-b border-primary-100/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Logo eCupFish"
              className="h-9 w-9 rounded-xl object-contain shadow-sm"
            />
            <div>
              <span className="text-lg font-extrabold tracking-tight text-primary-900">
                eCup<span className="text-secondary-500">Fish</span>
              </span>
              <span className="hidden sm:block text-[11px] font-medium text-primary-600 leading-none">
                Portal &amp; Aplikasi Android
              </span>
            </div>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-semibold text-primary-700">
            <a href="#fitur" className="hover:text-primary-950 transition-colors">
              Fitur
            </a>
            <a href="#pilih-apk" className="hover:text-primary-950 transition-colors">
              Download APK
            </a>
            <a href="#panduan" className="hover:text-primary-950 transition-colors">
              Panduan Install
            </a>
          </nav>

          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-xl bg-primary-900 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-primary-800 transition-colors"
          >
            Masuk Portal
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="relative overflow-hidden bg-gradient-to-br from-primary-950 via-primary-900 to-primary-800 text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 right-0 h-80 w-80 rounded-full bg-secondary-500/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 -left-16 h-80 w-80 rounded-full bg-primary-400/20 blur-3xl"
          />

          <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
            <div className="mx-auto max-w-3xl text-center">
              <div className="inline-flex items-center gap-2 rounded-full border border-secondary-400/35 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-secondary-200 backdrop-blur">
                <span className="h-2 w-2 rounded-full bg-secondary-400" />
                Versi 1.0.0 • Aplikasi Resmi Android
              </div>

              <h1 className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-tight">
                Marketplace &amp; Lelang{" "}
                <span className="text-secondary-400">Ikan Cupang Hias</span> dalam
                Satu Genggaman
              </h1>

              <p className="mt-4 text-sm sm:text-base text-primary-100/90 leading-relaxed">
                Temukan ikan cupang hias pilihan langsung dari pembudidaya, ikuti
                lelang live real-time, bayar praktis via Midtrans, dan nikmati
                perlindungan Garansi DOA 24 jam langsung dari HP Android Anda.
              </p>

              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                <a
                  href="#pilih-apk"
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-b from-secondary-400 to-secondary-500 px-6 py-3 text-sm font-bold text-primary-950 shadow-lg shadow-secondary-500/25 hover:from-secondary-300 hover:to-secondary-400 transition-all"
                >
                  <Download className="h-4 w-4" />
                  Download APK Android
                </a>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3 text-sm font-semibold text-white backdrop-blur hover:bg-white/20 transition-all"
                >
                  Masuk Portal Pembudidaya
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>

            {/* Highlight Fitur */}
            <div
              id="fitur"
              className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4"
            >
              {FEATURES.map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-card border border-white/15 bg-white/10 p-5 backdrop-blur-sm"
                  >
                    <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-secondary-400/20 text-secondary-300">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h2 className="mt-3 text-sm font-bold text-white">
                      {item.title}
                    </h2>
                    <p className="mt-1.5 text-xs leading-relaxed text-primary-100/85">
                      {item.desc}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Pilihan Varian APK Section */}
        <section id="pilih-apk" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-extrabold tracking-tight text-primary-950 sm:text-3xl">
              Pilih Tipe Aplikasi Sesuai Perangkat Android Anda
            </h2>
            <p className="mt-3 text-sm sm:text-base text-primary-700/90">
              Tersedia 3 varian instalasi APK resmi (v1.0.0) agar ukuran unduhan
              lebih hemat dan optimal di setiap arsitektur perangkat.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {APK_VARIANTS.map((apk) => {
              const Icon = apk.icon;
              return (
                <div
                  key={apk.id}
                  className={`flex flex-col justify-between rounded-2xl bg-white p-6 transition-shadow ${
                    apk.recommended
                      ? "border-2 border-primary-800 shadow-lg ring-4 ring-primary-100"
                      : "border border-primary-100 shadow-card hover:shadow-md"
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
                          apk.recommended
                            ? "bg-secondary-100 text-secondary-800"
                            : "bg-primary-50 text-primary-700"
                        }`}
                      >
                        {apk.badge}
                      </span>
                      <span className="text-xs font-bold text-primary-700">
                        {apk.size}
                      </span>
                    </div>

                    <div className="mt-5 flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                          apk.recommended
                            ? "bg-primary-900 text-secondary-400"
                            : "bg-primary-50 text-primary-700"
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <h3 className="text-base font-extrabold text-primary-950">
                        {apk.title}
                      </h3>
                    </div>

                    <p className="mt-4 text-sm leading-relaxed text-primary-700/90">
                      {apk.description}
                    </p>
                  </div>

                  <a
                    href={apk.href}
                    className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
                      apk.recommended
                        ? "bg-primary-900 text-white hover:bg-primary-800"
                        : "bg-primary-50 text-primary-900 hover:bg-primary-100"
                    }`}
                  >
                    <Download className="h-4 w-4" />
                    {apk.buttonLabel}
                  </a>
                </div>
              );
            })}
          </div>

          <p className="mt-6 text-center text-xs text-primary-600">
            Bingung memilih? Hampir semua HP Android keluaran 2018 ke atas
            menggunakan varian{" "}
            <strong className="text-primary-900">ARM64 (arm64-v8a)</strong>.
          </p>
        </section>

        {/* Panduan Singkat Instalasi */}
        <section
          id="panduan"
          className="border-t border-primary-100 bg-white py-14 sm:py-16"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-primary-950">
                  Cara Install APK di HP Android
                </h2>
                <p className="mt-1.5 text-sm text-primary-700">
                  Hanya butuh kurang dari 1 menit, tanpa perlu Play Store.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="h-4 w-4" />
                Bebas Iklan &amp; Terhubung Langsung ke Server eCupFish
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {INSTALL_STEPS.map((item) => (
                <div
                  key={item.step}
                  className="rounded-card border border-primary-100 bg-surface p-5"
                >
                  <span className="inline-block rounded-lg bg-primary-900 px-2.5 py-1 text-xs font-extrabold text-secondary-400">
                    Langkah {item.step}
                  </span>
                  <h3 className="mt-3 text-sm font-bold text-primary-950">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-primary-700">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-primary-100 bg-primary-950 text-primary-200">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-7 text-xs sm:flex-row sm:px-6">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Logo eCupFish"
              className="h-7 w-7 rounded-lg object-contain"
            />
            <span className="font-semibold text-white">
              eCupFish © {new Date().getFullYear()} • Marketplace &amp; Lelang Cupang Hias
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-5 font-medium">
            <a href="#pilih-apk" className="hover:text-white transition-colors">
              Download APK
            </a>
            <Link href="/login" className="hover:text-white transition-colors">
              Portal Pembudidaya
            </Link>
            <a
              href={RELEASE_TAG_URL}
              target="_blank"
              rel="noreferrer"
              className="hover:text-white transition-colors"
            >
              Rilis GitHub v1.0.0
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
