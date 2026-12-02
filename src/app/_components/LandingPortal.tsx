"use client";

import { useEffect, useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  AnimatePresence,
  MotionConfig,
  motion,
  useScroll,
  useSpring,
} from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  Cpu,
  CreditCard,
  Download,
  Gavel,
  Menu,
  Monitor,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from "lucide-react";

const RELEASE_TAG_URL =
  "https://github.com/MPashaAlFalaqi/Ecupfish-mobile-flutter/releases/tag/v1.0.1";
const RELEASE_BASE =
  "https://github.com/MPashaAlFalaqi/Ecupfish-mobile-flutter/releases/download/v1.0.1";

const EASE_SMOOTH = [0.22, 1, 0.36, 1] as const;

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

const HERO_STATS = [
  { value: "AI Grade", label: "Deteksi Kualitas Otomatis" },
  { value: "Real-Time", label: "Lelang & Chat Langsung" },
  { value: "24 Jam", label: "Garansi DOA Unboxing" },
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
    href: `${RELEASE_BASE}/eCupFish-v1.0.1-arm64-v8a.apk`,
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
    href: `${RELEASE_BASE}/eCupFish-v1.0.1-armeabi-v7a.apk`,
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
    href: `${RELEASE_BASE}/eCupFish-v1.0.1-x86_64.apk`,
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
    desc: "Ketuk file eCupFish-v1.0.1-*.apk dari notifikasi browser atau folder Download di HP Anda.",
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

const FAQS = [
  {
    q: "Apakah aman menginstall file APK di luar Google Play Store?",
    a: "Aman. File APK ini dibangun langsung dari source code resmi eCupFish dan di-hosting melalui GitHub Releases. Peringatan 'Sumber tidak dikenal' adalah prosedur standar Android setiap kali menginstall aplikasi di luar Play Store.",
  },
  {
    q: "Bagaimana cara memilih antara varian ARM64, ARMv7, atau x86_64?",
    a: "Hampir semua HP Android keluaran tahun 2018 ke atas (Samsung, Xiaomi, OPPO, vivo, Realme, Infinix, POCO) menggunakan ARM64 (arm64-v8a). Pilih ARMv7 hanya jika HP tergolong lawas atau muncul pesan aplikasi tidak kompatibel saat menginstall ARM64.",
  },
  {
    q: "Apakah aplikasi Android langsung terhubung ke data dashboard dan pembayaran?",
    a: "Ya, ketiga varian APK sudah dikonfigurasi untuk tersambung langsung ke server produksi eCupFish, database cloud, notifikasi realtime, serta sistem pembayaran Midtrans dan Garansi DOA.",
  },
];

const NAV_ITEMS = [
  { label: "Fitur", href: "#fitur" },
  { label: "Download APK", href: "#pilih-apk" },
  { label: "Panduan", href: "#panduan" },
  { label: "FAQ", href: "#faq" },
];

export default function LandingPortal() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAndroid, setIsAndroid] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 24,
    restDelta: 0.001,
  });

  useEffect(() => {
    setIsAndroid(/Android/i.test(navigator.userAgent));
  }, []);

  const handleNavClick = (e: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    const wasOpen = mobileMenuOpen;
    if (wasOpen) {
      setMobileMenuOpen(false);
    }
    const targetId = href.slice(1);
    const performScroll = () => {
      const el = document.getElementById(targetId);
      if (!el) return;
      const targetY = el.getBoundingClientRect().top + window.scrollY - 68;
      window.scrollTo({ top: Math.max(0, targetY), behavior: "smooth" });
      window.history.replaceState(null, "", href);
    };
    if (wasOpen) {
      window.setTimeout(performScroll, 260);
    } else {
      performScroll();
    }
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-surface text-primary-950 flex flex-col overflow-x-clip">
        {/* Sticky Glass Navbar + Scroll Progress Bar */}
        <header className="sticky top-0 z-40 border-b border-primary-100/80 bg-white/85 backdrop-blur-lg">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
            <Link href="/" className="flex items-center gap-2.5 group">
              <motion.img
                whileHover={{ rotate: -6, scale: 1.05 }}
                transition={{ type: "spring", stiffness: 320, damping: 18 }}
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
              {NAV_ITEMS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={(e) => handleNavClick(e, item.href)}
                  className="relative py-1 hover:text-primary-950 transition-colors after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-0 after:rounded-full after:bg-secondary-500 after:transition-all after:duration-300 hover:after:w-full"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="flex items-center gap-2">
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary-900 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-sm hover:bg-primary-800 transition-colors"
                >
                  Masuk Portal
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </motion.div>

              <button
                type="button"
                aria-label="Toggle menu navigasi"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-primary-100 bg-white text-primary-800 md:hidden hover:bg-primary-50 transition-colors"
              >
                {mobileMenuOpen ? (
                  <X className="h-4 w-4" />
                ) : (
                  <Menu className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {/* Mobile Menu Drawer */}
          <AnimatePresence initial={false}>
            {mobileMenuOpen && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.25, ease: EASE_SMOOTH }}
                className="overflow-hidden border-t border-primary-100 bg-white/95 md:hidden"
              >
                <div className="flex flex-col gap-1 px-4 py-3">
                  {NAV_ITEMS.map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={(e) => handleNavClick(e, item.href)}
                      className="rounded-xl px-3 py-2.5 text-sm font-semibold text-primary-800 hover:bg-primary-50 transition-colors"
                    >
                      {item.label}
                    </a>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Animated Scroll Progress Indicator */}
          <motion.div
            style={{ scaleX }}
            className="h-[3px] origin-left bg-gradient-to-r from-secondary-400 via-secondary-500 to-primary-400"
          />
        </header>

        <main className="flex-1">
          {/* Hero Section */}
          <section className="relative overflow-hidden bg-gradient-to-br from-primary-950 via-primary-900 to-primary-800 text-white">
            {/* Subtle dot pattern */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  "radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)",
                backgroundSize: "24px 24px",
              }}
            />

            {/* Drifting ambient glow orbs */}
            <motion.div
              aria-hidden="true"
              animate={{ x: [0, 24, 0], y: [0, -18, 0], scale: [1, 1.08, 1] }}
              transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute -top-24 right-4 h-96 w-96 rounded-full bg-secondary-500/20 blur-3xl"
            />
            <motion.div
              aria-hidden="true"
              animate={{ x: [0, -20, 0], y: [0, 22, 0], scale: [1, 1.1, 1] }}
              transition={{ duration: 12, repeat: Infinity, ease: "easeInOut" }}
              className="pointer-events-none absolute -bottom-28 -left-16 h-96 w-96 rounded-full bg-primary-400/25 blur-3xl"
            />

            <div className="relative mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20">
              <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12">
                {/* Left Column */}
                <div className="lg:col-span-7 text-center lg:text-left">
                  <motion.div
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5, ease: EASE_SMOOTH }}
                    className="inline-flex items-center gap-2 rounded-full border border-secondary-400/35 bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-secondary-200 backdrop-blur"
                  >
                    <span className="relative flex h-2 w-2">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary-300 opacity-75" />
                      <span className="relative inline-flex h-2 w-2 rounded-full bg-secondary-400" />
                    </span>
                    Versi 1.0.1 • Aplikasi Resmi Android
                  </motion.div>

                  <motion.h1
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.08, ease: EASE_SMOOTH }}
                    className="mt-5 text-3xl font-extrabold tracking-tight sm:text-5xl sm:leading-[1.12]"
                  >
                    Marketplace &amp; Lelang{" "}
                    <span className="bg-gradient-to-r from-secondary-300 via-secondary-400 to-secondary-200 bg-clip-text text-transparent">
                      Ikan Cupang Hias
                    </span>{" "}
                    dalam Satu Genggaman
                  </motion.h1>

                  <motion.p
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.16, ease: EASE_SMOOTH }}
                    className="mt-4 mx-auto lg:mx-0 max-w-xl text-sm sm:text-base text-primary-100/90 leading-relaxed"
                  >
                    Temukan ikan cupang hias pilihan langsung dari pembudidaya,
                    ikuti lelang live real-time, bayar praktis via Midtrans, dan
                    nikmati perlindungan Garansi DOA 24 jam langsung dari HP
                    Android Anda.
                  </motion.p>

                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.24, ease: EASE_SMOOTH }}
                    className="mt-8 flex flex-wrap items-center justify-center lg:justify-start gap-3"
                  >
                    <motion.a
                      whileHover={{ scale: 1.03, y: -2 }}
                      whileTap={{ scale: 0.97 }}
                      href="#pilih-apk"
                      onClick={(e) => handleNavClick(e, "#pilih-apk")}
                      className="group relative inline-flex items-center gap-2 overflow-hidden rounded-xl bg-gradient-to-b from-secondary-400 to-secondary-500 px-6 py-3.5 text-sm font-bold text-primary-950 shadow-lg shadow-secondary-500/25 hover:from-secondary-300 hover:to-secondary-400 transition-all"
                    >
                      <Download className="h-4 w-4 transition-transform group-hover:translate-y-0.5" />
                      Download APK Android
                    </motion.a>

                    <motion.div
                      whileHover={{ scale: 1.03, y: -2 }}
                      whileTap={{ scale: 0.97 }}
                    >
                      <Link
                        href="/login"
                        className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 py-3.5 text-sm font-semibold text-white backdrop-blur hover:bg-white/20 transition-all"
                      >
                        Masuk Portal Pembudidaya
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    </motion.div>
                  </motion.div>

                  {/* Stats row */}
                  <motion.div
                    initial={{ opacity: 0, y: 18 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.6, delay: 0.32, ease: EASE_SMOOTH }}
                    className="mt-10 grid grid-cols-3 gap-4 border-t border-white/15 pt-6 max-w-lg mx-auto lg:mx-0"
                  >
                    {HERO_STATS.map((stat) => (
                      <div key={stat.value}>
                        <div className="text-base sm:text-lg font-extrabold text-secondary-300">
                          {stat.value}
                        </div>
                        <div className="mt-0.5 text-[11px] sm:text-xs text-primary-100/80">
                          {stat.label}
                        </div>
                      </div>
                    ))}
                  </motion.div>
                </div>

                {/* Right Column: Interactive Floating Phone Mockup */}
                <motion.div
                  initial={{ opacity: 0, y: 24, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ duration: 0.75, delay: 0.18, ease: EASE_SMOOTH }}
                  className="lg:col-span-5 flex justify-center"
                >
                  <div className="relative w-full max-w-[300px] sm:max-w-[320px]">
                    {/* Floating Phone Frame */}
                    <motion.div
                      animate={{ y: [0, -10, 0] }}
                      transition={{
                        duration: 6,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      whileHover={{ rotateY: -4, rotateX: 2, scale: 1.02 }}
                      className="rounded-[2.4rem] border border-white/20 bg-primary-950/90 p-3 shadow-2xl shadow-black/40 backdrop-blur-xl"
                    >
                      <div className="overflow-hidden rounded-[1.85rem] bg-surface text-primary-950">
                        {/* App Status Bar */}
                        <div className="flex items-center justify-between bg-primary-900 px-4 py-3 text-white">
                          <div className="flex items-center gap-2">
                            <img
                              src="/logo.png"
                              alt="eCupFish App"
                              className="h-6 w-6 rounded-md object-contain"
                            />
                            <span className="text-xs font-extrabold tracking-tight">
                              eCup<span className="text-secondary-400">Fish</span>
                            </span>
                          </div>
                          <span className="inline-flex items-center gap-1 rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-200">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-rose-400" />
                            LIVE LELANG
                          </span>
                        </div>

                        {/* App Showcase Body */}
                        <div className="space-y-3 p-4">
                          <div className="rounded-2xl border border-primary-100 bg-white p-3.5 shadow-sm">
                            <div className="flex items-center justify-between">
                              <span className="rounded-full bg-secondary-100 px-2 py-0.5 text-[10px] font-bold text-secondary-800">
                                Grade A • Contest
                              </span>
                              <span className="text-[10px] font-semibold text-emerald-600">
                                ● Tersedia
                              </span>
                            </div>

                            <div className="mt-3 rounded-xl bg-gradient-to-br from-primary-900 via-primary-800 to-primary-700 p-3 text-white">
                              <p className="text-xs font-extrabold">
                                Cupang Plakat Blue Rim
                              </p>
                              <p className="mt-0.5 text-[11px] text-primary-200">
                                Sirip simetris, warna tegas, sehat aktif
                              </p>
                              <div className="mt-3 flex items-baseline justify-between">
                                <span className="text-sm font-extrabold text-secondary-300">
                                  Rp 150.000
                                </span>
                                <span className="rounded-lg bg-white/15 px-2 py-0.5 text-[10px] font-semibold">
                                  AI 96%
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between rounded-xl border border-primary-100 bg-white px-3.5 py-2.5 text-xs shadow-sm">
                            <div className="flex items-center gap-2">
                              <ShieldCheck className="h-4 w-4 text-emerald-600" />
                              <span className="font-semibold text-primary-900">
                                Garansi DOA 24 Jam
                              </span>
                            </div>
                            <span className="text-[10px] font-bold text-primary-600">
                              Aktif
                            </span>
                          </div>
                        </div>
                      </div>
                    </motion.div>

                    {/* Floating Notification Chip 1 */}
                    <motion.div
                      animate={{ y: [0, -6, 0] }}
                      transition={{
                        duration: 4.5,
                        delay: 0.4,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      className="hidden sm:flex items-center gap-2 rounded-2xl border border-white/25 bg-white/95 px-3.5 py-2 text-xs font-bold text-primary-950 shadow-xl backdrop-blur absolute -left-8 bottom-14"
                    >
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                      </span>
                      Midtrans Lunas
                    </motion.div>

                    {/* Floating Notification Chip 2 */}
                    <motion.div
                      animate={{ y: [0, 6, 0] }}
                      transition={{
                        duration: 5,
                        delay: 1,
                        repeat: Infinity,
                        ease: "easeInOut",
                      }}
                      className="hidden sm:flex items-center gap-2 rounded-2xl border border-secondary-300/60 bg-primary-900/95 px-3.5 py-2 text-xs font-bold text-white shadow-xl backdrop-blur absolute -right-6 top-16"
                    >
                      <Gavel className="h-3.5 w-3.5 text-secondary-400" />
                      <span>Bid Baru +Rp 25rb</span>
                    </motion.div>
                  </div>
                </motion.div>
              </div>
            </div>
          </section>

          {/* Highlight Fitur Section */}
          <section id="fitur" className="scroll-mt-20 mx-auto max-w-6xl px-4 pt-14 sm:px-6 sm:pt-16">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, ease: EASE_SMOOTH }}
              className="mx-auto max-w-2xl text-center"
            >
              <span className="inline-block rounded-full bg-primary-100 px-3 py-1 text-xs font-bold text-primary-800">
                Keunggulan Aplikasi
              </span>
              <h2 className="mt-3 text-2xl font-extrabold tracking-tight text-primary-950 sm:text-3xl">
                Dirancang Khusus untuk Hobi &amp; Pembudidaya Cupang
              </h2>
            </motion.div>

            <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <motion.div
                    key={item.title}
                    initial={{ opacity: 0, y: 22 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.5,
                      delay: idx * 0.08,
                      ease: EASE_SMOOTH,
                    }}
                    whileHover={{ y: -6 }}
                    className="group relative overflow-hidden rounded-card border border-primary-100 bg-white p-5 shadow-card transition-shadow hover:shadow-lg"
                  >
                    <div className="absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-primary-700 to-secondary-500 transition-transform duration-300 group-hover:scale-x-100" />
                    <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary-50 text-primary-800 transition-colors group-hover:bg-primary-900 group-hover:text-secondary-400">
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-3.5 text-sm font-extrabold text-primary-950">
                      {item.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-primary-700/90">
                      {item.desc}
                    </p>
                  </motion.div>
                );
              })}
            </div>
          </section>

          {/* Pilihan Varian APK Section */}
          <section
            id="pilih-apk"
            className="scroll-mt-20 mx-auto max-w-6xl px-4 py-14 sm:px-6 sm:py-20"
          >
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.55, ease: EASE_SMOOTH }}
              className="mx-auto max-w-2xl text-center"
            >
              <AnimatePresence>
                {isAndroid && (
                  <motion.div
                    initial={{ opacity: 0, y: -8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0 }}
                    className="mb-4 inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-4 py-1.5 text-xs font-semibold text-emerald-800"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    Perangkat Android terdeteksi — Varian ARM64 direkomendasikan
                  </motion.div>
                )}
              </AnimatePresence>

              <h2 className="text-2xl font-extrabold tracking-tight text-primary-950 sm:text-3xl">
                Pilih Tipe Aplikasi Sesuai Perangkat Android Anda
              </h2>
              <p className="mt-3 text-sm sm:text-base text-primary-700/90">
                Tersedia 3 varian instalasi APK resmi (v1.0.1) agar ukuran unduhan
                lebih hemat dan optimal di setiap arsitektur perangkat.
              </p>
            </motion.div>

            <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
              {APK_VARIANTS.map((apk, idx) => {
                const Icon = apk.icon;
                return (
                  <motion.div
                    key={apk.id}
                    initial={{ opacity: 0, y: 24 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.55,
                      delay: idx * 0.1,
                      ease: EASE_SMOOTH,
                    }}
                    whileHover={{ y: apk.recommended ? -8 : -5 }}
                    className={`flex flex-col justify-between rounded-2xl bg-white p-6 transition-shadow ${
                      apk.recommended
                        ? "border-2 border-primary-800 shadow-xl ring-4 ring-primary-100/80"
                        : "border border-primary-100 shadow-card hover:shadow-lg"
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
                        <span className="rounded-lg bg-surface px-2.5 py-1 text-xs font-extrabold text-primary-800">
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

                    <motion.a
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.97 }}
                      href={apk.href}
                      className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-bold transition-colors ${
                        apk.recommended
                          ? "bg-primary-900 text-white shadow-md shadow-primary-900/20 hover:bg-primary-800"
                          : "bg-primary-50 text-primary-900 hover:bg-primary-100"
                      }`}
                    >
                      <Download className="h-4 w-4" />
                      {apk.buttonLabel}
                    </motion.a>
                  </motion.div>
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
            className="scroll-mt-20 border-t border-primary-100 bg-white py-14 sm:py-16"
          >
            <div className="mx-auto max-w-6xl px-4 sm:px-6">
              <motion.div
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.5, ease: EASE_SMOOTH }}
                className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end"
              >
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
              </motion.div>

              <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {INSTALL_STEPS.map((item, idx) => (
                  <motion.div
                    key={item.step}
                    initial={{ opacity: 0, y: 20 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.5,
                      delay: idx * 0.08,
                      ease: EASE_SMOOTH,
                    }}
                    whileHover={{ y: -4 }}
                    className="rounded-card border border-primary-100 bg-surface p-5 transition-shadow hover:shadow-md"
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
                  </motion.div>
                ))}
              </div>
            </div>
          </section>

          {/* FAQ Accordion Section */}
          <section id="faq" className="scroll-mt-20 mx-auto max-w-4xl px-4 py-14 sm:px-6 sm:py-16">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.3 }}
              transition={{ duration: 0.5, ease: EASE_SMOOTH }}
              className="text-center"
            >
              <h2 className="text-2xl font-extrabold tracking-tight text-primary-950">
                Pertanyaan Umum
              </h2>
              <p className="mt-2 text-sm text-primary-700">
                Informasi singkat sebelum menginstall aplikasi eCupFish Android.
              </p>
            </motion.div>

            <div className="mt-8 space-y-3">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <motion.div
                    key={item.q}
                    initial={{ opacity: 0, y: 14 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{
                      duration: 0.45,
                      delay: idx * 0.07,
                      ease: EASE_SMOOTH,
                    }}
                    className="overflow-hidden rounded-2xl border border-primary-100 bg-white shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                    >
                      <span className="text-sm font-bold text-primary-950">
                        {item.q}
                      </span>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.25, ease: EASE_SMOOTH }}
                        className="shrink-0 text-primary-700"
                      >
                        <ChevronDown className="h-4 w-4" />
                      </motion.span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.28, ease: EASE_SMOOTH }}
                          className="overflow-hidden"
                        >
                          <div className="border-t border-primary-50 px-5 pb-4 pt-3 text-xs sm:text-sm leading-relaxed text-primary-700">
                            {item.a}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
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
              <a
                href="#pilih-apk"
                onClick={(e) => handleNavClick(e, "#pilih-apk")}
                className="hover:text-white transition-colors"
              >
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
                Rilis GitHub v1.0.1
              </a>
            </div>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
