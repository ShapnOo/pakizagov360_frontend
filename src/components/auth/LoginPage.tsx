import { useEffect, useRef, useState, type FormEvent, type MouseEvent } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  FileCheck2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { DEMO_ROLE_PROFILES, useAppStore, type EOfficeRole } from "@/stores/useAppStore";

interface LoginPageProps {
  onLoginSuccess: () => void;
  onOpenDakTrack?: () => void;
}

/**
 * 60fps requestAnimationFrame SVG liquid-wave boundary for Pakiza Gov360.
 * Crisp white-porcelain left showcase blending into dignified deep navy form zone.
 */
function GovLiquidWaveOverlay({ mouseYRatio }: { mouseYRatio: number }) {
  const pathRef = useRef<SVGPathElement | null>(null);
  const mouseYRef = useRef(mouseYRatio);
  mouseYRef.current = mouseYRatio;

  useEffect(() => {
    let rafId = 0;
    const start = performance.now();

    const tick = (now: number) => {
      const elapsed = (now - start) / 1000;
      const introT = Math.min(1, elapsed / 0.85);
      const ease = 1 - Math.pow(1 - introT, 3);
      const baseX = 14 + (51.5 - 14) * ease;

      const mPull = (mouseYRef.current - 0.5) * 3.0;
      const w1 = 2.2 * Math.sin(elapsed * 1.25) + 0.8 * Math.cos(elapsed * 2.0);
      const w2 = 2.8 * Math.sin(elapsed * 0.95 + 1.2) + mPull;
      const w3 = 2.1 * Math.cos(elapsed * 1.15 + 2.0);

      const xTop = baseX + w1;
      const xMid1 = baseX - 3.6 + w2;
      const xMid2 = baseX + 3.6 - w2 * 0.6;
      const xBot = baseX + w3;

      const d = [
        "M 0 0",
        `L ${xTop.toFixed(2)} 0`,
        `C ${xMid1.toFixed(2)} 30, ${xMid2.toFixed(2)} 68, ${xBot.toFixed(2)} 100`,
        "L 0 100 Z",
      ].join(" ");

      if (pathRef.current) {
        pathRef.current.setAttribute("d", d);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 hidden h-full w-full md:block"
    >
      <defs>
        <linearGradient id="govPorcelainGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="55%" stopColor="#F2FAF6" />
          <stop offset="100%" stopColor="#DCF0E8" />
        </linearGradient>
      </defs>
      <path
        ref={pathRef}
        d="M 0 0 L 50 0 C 47 30, 54 68, 50 100 L 0 100 Z"
        fill="url(#govPorcelainGrad)"
      />
    </svg>
  );
}

/**
 * Animated Government ERP emblem centerpiece with orbiting rings and compliance pills.
 */
function GovEmblemScene({ isBn }: { isBn: boolean }) {
  return (
    <div className="relative mx-auto flex h-64 w-64 items-center justify-center sm:h-72 sm:w-72">
      {/* Ambient pulsing halo — Bangladesh green with subtle crimson warmth */}
      <div
        className="absolute inset-5 rounded-full bg-gradient-to-br from-[#006A4E]/15 via-emerald-100/70 to-[#F42A41]/12 blur-[2px]"
        style={{ animation: "govPulseRing 5.2s ease-in-out infinite" }}
      />
      {/* Orbiting dashed outer ring */}
      <div
        className="absolute inset-2 rounded-full border border-dashed border-[#006A4E]/40"
        style={{ animation: "govOrbitSpin 34s linear infinite" }}
      />
      {/* Counter-rotating dotted inner ring */}
      <div
        className="absolute inset-8 rounded-full border border-dotted border-[#DA291C]/35"
        style={{ animation: "govOrbitSpin 24s linear infinite reverse" }}
      />

      {/* Centerpiece Medallion */}
      <div className="relative z-10 flex size-32 items-center justify-center rounded-full border-2 border-white bg-white shadow-[0_18px_45px_rgba(11,31,58,0.18)] p-3">
        <img
          src="/images/bangladesh-gov-logo.png"
          alt="Government of the People's Republic of Bangladesh"
          className="size-full object-contain"
        />
      </div>

      {/* Pill 1: Secretariat Instructions */}
      <div
        className="absolute top-3 right-0 z-20 flex items-center gap-1.5 rounded-full border border-emerald-200 bg-white/95 px-2.5 py-1 text-[10px] font-bold text-[#006A4E] shadow-md"
        style={{ animation: "govFloatA 4.8s ease-in-out infinite" }}
      >
        <span className="size-2 rounded-full bg-[#006A4E]" />
        {isBn ? "সচিবালয় নির্দেশমালা" : "Secretariat Rules"}
      </div>

      {/* Pill 2: 22-Digit e-Nothi */}
      <div
        className="absolute bottom-8 left-0 z-20 flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white/95 px-2.5 py-1.5 text-[10px] font-bold text-[#9F1239] shadow-md"
        style={{ animation: "govFloatB 5.4s ease-in-out infinite" }}
      >
        <FileCheck2 className="size-3.5 text-[#DA291C]" />
        {isBn ? "২২-ডিজিট ই-নথি" : "22-Digit e-Nothi"}
      </div>

      {/* Pill 3: Secure Audit */}
      <div
        className="absolute top-14 left-0 z-20 flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-slate-700 shadow-sm"
        style={{ animation: "govFloatA 5.8s ease-in-out infinite 0.5s" }}
      >
        <ShieldCheck className="size-3 text-[#006A4E]" />
        {isBn ? "নিরাপদ অডিট" : "Audit Ready"}
      </div>

      {/* Pill 4: RBAC */}
      <div
        className="absolute right-1 bottom-12 z-20 flex items-center gap-1 rounded-full border border-sky-200 bg-white/95 px-2.5 py-1 text-[10px] font-semibold text-sky-900 shadow-sm"
        style={{ animation: "govFloatB 6.1s ease-in-out infinite 0.4s" }}
      >
        <Sparkles className="size-3 text-sky-600" />
        RBAC · SSL
      </div>
    </div>
  );
}

const DEMO_ROLES: EOfficeRole[] = ["SUPER_ADMIN", "ADMIN", "AUTH", "SO", "DA", "REG", "AUD"];

export function LoginPage({ onLoginSuccess, onOpenDakTrack }: LoginPageProps) {
  const { activeRole, setActiveRole, language, toggleLanguage } = useAppStore();
  const isBn = language === "bn";
  const cardRef = useRef<HTMLDivElement | null>(null);
  const currentProfile = DEMO_ROLE_PROFILES[activeRole];

  const [email, setEmail] = useState(currentProfile.email);
  const [password, setPassword] = useState("gov360demo");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [ready, setReady] = useState(false);
  const [mouseYRatio, setMouseYRatio] = useState(0.5);
  const [glowPos, setGlowPos] = useState({ x: 75, y: 40 });

  useEffect(() => {
    const t = setTimeout(() => setReady(true), 100);
    return () => clearTimeout(t);
  }, []);

  useEffect(() => {
    setEmail(DEMO_ROLE_PROFILES[activeRole].email);
  }, [activeRole]);

  function handlePointerMove(e: MouseEvent<HTMLDivElement>) {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const xPct = ((e.clientX - rect.left) / rect.width) * 100;
    const yRatio = (e.clientY - rect.top) / rect.height;
    setMouseYRatio(Math.max(0, Math.min(1, yRatio)));
    setGlowPos({ x: xPct, y: yRatio * 100 });
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    window.setTimeout(() => {
      setLoading(false);
      onLoginSuccess();
    }, 450);
  }

  return (
    <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-gradient-to-br from-[#002B20] via-[#004D38] to-[#006A4E] p-4 sm:p-6">
      {/* Subtle architectural dot grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          backgroundImage:
            "radial-gradient(circle at 1px 1px, rgba(167,243,208,0.45) 1px, transparent 0)",
          backgroundSize: "28px 28px",
        }}
      />
      {/* Ambient Bangladesh flag green & subtle crimson glow orbs */}
      <div className="pointer-events-none absolute -top-28 -left-24 size-80 rounded-full bg-[#00A878]/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 -bottom-28 size-96 rounded-full bg-[#F42A41]/20 blur-3xl" />

      {/* Centered Split-Screen Card */}
      <div
        ref={cardRef}
        onMouseMove={handlePointerMove}
        className="relative grid min-h-[580px] w-full max-w-[1000px] grid-cols-1 overflow-hidden rounded-[26px] border border-white/15 bg-[#003E2E]/92 shadow-[0_28px_80px_rgba(0,22,16,0.68)] backdrop-blur-xl md:grid-cols-12"
      >
        {/* Pointer-reactive radial specular glow */}
        <div
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(420px circle at ${glowPos.x}% ${glowPos.y}%, rgba(244,42,65,0.14), transparent 65%)`,
          }}
        />

        {/* Language Toggle top-right */}
        <button
          type="button"
          onClick={toggleLanguage}
          className="absolute top-4 right-4 z-30 h-8 rounded-full border border-white/20 bg-white/10 px-3 text-[11px] font-bold text-white backdrop-blur-md transition hover:bg-white/20 cursor-pointer"
        >
          {isBn ? "EN" : "বাংলা"}
        </button>

        {/* 60fps Liquid-Wave Overlay */}
        <GovLiquidWaveOverlay mouseYRatio={mouseYRatio} />

        {/* Mobile Header */}
        <div className="relative z-10 flex items-center gap-2.5 bg-gradient-to-r from-white to-[#E6F4F0] px-6 py-4 text-[#0B1F3A] md:hidden">
          <div className="flex size-9 items-center justify-center rounded-xl bg-white p-1 shadow-xs border border-emerald-200/70">
            <img
              src="/images/bangladesh-gov-logo.png"
              alt="Bangladesh Government Logo"
              className="size-full object-contain"
            />
          </div>
          <div>
            <div className="text-[13px] font-extrabold leading-tight">Pakiza Gov360</div>
            <div className="text-[10px] font-semibold text-[#006A4E]">
              {isBn ? "ডিজিটাল ই-অফিস ও ইআরপি" : "Digital Government ERP"}
            </div>
          </div>
        </div>

        {/* Left Light Porcelain Showcase Zone */}
        <section className="relative z-10 hidden flex-col justify-between p-9 text-[#0B1F3A] md:col-span-6 md:flex">
          <div
            className={`flex items-center gap-3 transition-all duration-500 ${
              ready ? "translate-y-0 opacity-100" : "-translate-y-2 opacity-0"
            }`}
          >
            <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-sm border border-emerald-200/70">
              <img
                src="/images/bangladesh-gov-logo.png"
                alt="Bangladesh Government Logo"
                className="size-full object-contain"
              />
            </div>
            <div>
              <p className="text-[13px] font-extrabold tracking-tight text-[#0B1F3A]">
                Pakiza Gov360 ERP
              </p>
              <p className="text-[10.5px] font-semibold text-[#006A4E]">
                {isBn
                  ? "গণপ্রজাতন্ত্রী বাংলাদেশ সরকার • ডিজিটাল প্ল্যাটফর্ম"
                  : "Digital Government Administration Suite"}
              </p>
            </div>
          </div>

          <div
            className={`my-auto space-y-3 text-center transition-all delay-100 duration-700 ${
              ready ? "scale-100 opacity-100" : "scale-95 opacity-0"
            }`}
          >
            <GovEmblemScene isBn={isBn} />
            <div className="mx-auto max-w-xs space-y-1.5">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-[10.5px] font-bold text-[#006A4E] ring-1 ring-emerald-200">
                <ShieldCheck className="size-3" />
                {isBn ? "নিরাপদ সরকারি প্রবেশদ্বার" : "Unified Government Portal"}
              </div>
              <h2 className="text-[19px] font-extrabold tracking-tight text-[#0B1F3A]">
                {isBn
                  ? "স্বচ্ছ, গতিশীল ও কাগজবিহীন দাপ্তরিক ব্যবস্থাপনা।"
                  : "Transparent, paperless governance."}
              </h2>
              <p className="text-[11.5px] leading-relaxed text-slate-600">
                {isBn
                  ? "ই-অফিস, ডাক, নথি, পত্রজারি, রাজস্ব, বাজেট ও নাগরিক সেবা পরিচালনা করুন এক প্ল্যাটফর্মে।"
                  : "Manage e-Office, Dak, Nothi, Potrojari, revenue, budget, and citizen services from one secure workspace."}
              </p>
            </div>
          </div>

          <p className="text-[10.5px] font-medium text-slate-500">
            {isBn
              ? "সচিবালয় নির্দেশমালা ২০২৪ অনুসরণে প্রস্তুত"
              : "Compliant with Secretariat Instructions, 2024"}
          </p>
        </section>

        {/* Right Deep Navy Sign-In Form Zone */}
        <section className="relative z-10 flex flex-col justify-center px-7 py-9 text-white sm:px-10 md:col-span-6 lg:px-12">
          <div
            className={`mx-auto w-full max-w-[360px] transition-all delay-150 duration-500 ${
              ready ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            <p className="text-[10.5px] font-bold tracking-[0.14em] text-emerald-300 uppercase">
              {isBn ? "অনুমোদিত কর্মকর্তা প্রবেশ" : "Authorized Officer Access"}
            </p>
            <h1 className="mt-1 text-[23px] font-extrabold tracking-tight text-white">
              {isBn ? "সিস্টেমে সাইন ইন করুন" : "Sign in to Gov360"}
            </h1>
            <p className="mt-1 text-[12px] text-sky-100/75">
              {isBn
                ? "আপনার সরকারি ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন।"
                : "Enter your official credentials to access your modules."}
            </p>
            <div className="mt-3 rounded-lg border border-amber-300/35 bg-amber-400/12 px-3 py-2 text-[10.5px] font-medium text-amber-100">
              {isBn
                ? "ডেমো মোড: এটি ফ্রন্টএন্ড প্রোটোটাইপ (localStorage ভিত্তিক মক ডেটা, কোনো লাইভ ব্যাকএন্ড সংযুক্ত নয়)।"
                : "Demo Mode: Frontend prototype using localStorage mock data — no live backend authentication."}
            </div>

            {/* Quick Demo Role Selector */}
            <div className="mt-4">
              <div className="mb-1.5 text-[10px] font-bold uppercase tracking-wider text-sky-200/75">
                {isBn ? "ডেমো রোল নির্বাচন করুন" : "Quick Demo Role"}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {DEMO_ROLES.map((r) => {
                  const isActive = r === activeRole;
                  return (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setActiveRole(r)}
                      className={`rounded-full px-2.5 py-1 text-[10px] font-bold transition cursor-pointer border ${
                        isActive
                          ? "border-emerald-300 bg-emerald-400/20 text-emerald-100 shadow-xs"
                          : "border-white/15 bg-white/5 text-sky-100/75 hover:bg-white/10"
                      }`}
                    >
                      {r}
                    </button>
                  );
                })}
              </div>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-sky-100/90">
                  {isBn ? "সরকারি ইমেইল / ইউজার আইডি" : "Official Email / User ID"}
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute top-3 left-3.5 size-4 text-sky-200/65" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="officer@gov360.gov.bd"
                    className="h-10.5 w-full rounded-full border border-white/25 bg-white/[0.07] pr-4 pl-10 text-[12.5px] text-white placeholder:text-sky-100/40 transition focus:border-emerald-300 focus:bg-white/[0.12] focus:ring-2 focus:ring-emerald-300/30 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-[11.5px] font-semibold text-sky-100/90">
                  {isBn ? "পাসওয়ার্ড" : "Password"}
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute top-3 left-3.5 size-4 text-sky-200/65" />
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={isBn ? "পাসওয়ার্ড লিখুন" : "Enter password"}
                    className="h-10.5 w-full rounded-full border border-white/25 bg-white/[0.07] pr-10 pl-10 text-[12.5px] text-white placeholder:text-sky-100/40 transition focus:border-emerald-300 focus:bg-white/[0.12] focus:ring-2 focus:ring-emerald-300/30 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute top-2.5 right-3 rounded-full p-1 text-sky-200/70 transition hover:bg-white/10 hover:text-white cursor-pointer"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-full bg-white text-[13px] font-extrabold text-[#004D38] shadow-lg shadow-black/25 transition hover:bg-emerald-50 active:scale-[0.98] disabled:opacity-60 cursor-pointer"
              >
                <span>
                  {loading
                    ? isBn
                      ? "যাচাই করা হচ্ছে..."
                      : "Signing in..."
                    : isBn
                      ? "প্রবেশ করুন"
                      : "Sign In"}
                </span>
                {!loading && <ArrowRight className="size-4" />}
              </button>
            </form>

            <p className="mt-4 text-center text-[10.5px] text-sky-100/60">
              {isBn
                ? `সক্রিয় ডেমো: ${currentProfile.nameBn} (${currentProfile.designationBn})`
                : `Demo Session: ${currentProfile.nameEn} (${currentProfile.designationEn})`}
            </p>
            {onOpenDakTrack && (
              <div className="mt-3 text-center">
                <button
                  type="button"
                  onClick={onOpenDakTrack}
                  className="text-[11px] font-bold text-emerald-300 hover:text-emerald-200 hover:underline cursor-pointer"
                >
                  {isBn ? "নাগরিক ডাক ট্র্যাক করুন →" : "Track Citizen Dak →"}
                </button>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
