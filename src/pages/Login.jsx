import React, { useState } from "react";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Loader2,
  Lock,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertTriangle,
  User,
  Check,
  ArrowRight,
  Car,
  Building2,
  Siren,
} from "lucide-react";
import { useFirebase } from "../hooks/useFirebase";

// Import logo images
import ipatrollerLogo from "/images/Ipatroller_Logo.png";
import logoFallback from "/images/logo.svg";

const MODULES = [
  { icon: Car, title: "I-Patroller", description: "Daily patrol compliance" },
  { icon: Building2, title: "Command Center", description: "Barangay weekly reports" },
  { icon: Siren, title: "Incidents", description: "Public-safety logs" },
];

function BrandLogo({ className }) {
  return (
    <img
      src={ipatrollerLogo}
      alt="I-Patroller logo"
      className={className}
      onError={(e) => { e.target.src = logoFallback; }}
    />
  );
}

export default function Login({ onLogin }) {
  const [formData, setFormData] = useState({
    username: "",
    password: "",
    keepLoggedIn: false,
  });
  const [error, setError] = useState("");

  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const { signIn } = useFirebase();
  // Only autofocus on larger screens — on phones it pops the keyboard over the page immediately.
  const [autoFocusUsername] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(min-width: 640px)").matches
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const result = await signIn(formData.username, formData.password, formData.keepLoggedIn);

      if (result.success) {
        onLogin();
      } else {
        setError(result.error || "Invalid email or password.");
      }
    } catch (error) {
      console.error('❌ Login error:', error);
      if (error.code === 'auth/user-not-found') {
        setError("User not found. Please contact administrator.");
      } else if (error.code === 'auth/wrong-password') {
        setError("Incorrect password. Please try again.");
      } else if (error.code === 'auth/too-many-requests') {
        setError("Too many failed attempts. Try again later.");
      } else if (error.code === 'auth/network-request-failed') {
        setError("Network error. Check your connection.");
      } else {
        setError("Login failed. Please try again.");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  return (
    <div className="relative flex min-h-dvh w-full flex-col overflow-hidden bg-slate-950 text-white">
      {/* ── Full-screen brand background ───────────────────── */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-950 to-indigo-950" />
      <div className="pointer-events-none absolute -left-40 -top-40 size-[36rem] rounded-full bg-blue-600/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-48 -right-32 size-[34rem] rounded-full bg-indigo-500/20 blur-3xl" />
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage: "radial-gradient(ellipse at center, #000 40%, transparent 80%)",
          WebkitMaskImage: "radial-gradient(ellipse at center, #000 40%, transparent 80%)",
        }}
      />

      {/* ── Top bar ─────────────────────────────────────────── */}
      <header className="relative z-10 hidden items-center justify-between px-4 py-4 sm:flex sm:px-10 sm:py-5">
        <div className="flex items-center gap-3">
          <div className="flex size-10 items-center justify-center rounded-xl bg-white/10 p-1.5 ring-1 ring-white/15 backdrop-blur">
            <BrandLogo className="size-full object-contain" />
          </div>
          <div className="leading-tight">
            <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-200/80 sm:text-[10px]">1Bataan</p>
            <p className="text-sm font-bold">I-Patroller</p>
          </div>
        </div>
        <span className="hidden items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-blue-100 backdrop-blur sm:inline-flex">
          <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
          Secure government portal
        </span>
      </header>

      {/* ── Centered card ───────────────────────────────────── */}
      <main className="relative z-10 flex flex-1 flex-col sm:items-center sm:justify-center sm:px-6 sm:py-6">
        {/* Mobile hero */}
        <div className="flex flex-col items-center px-6 pt-[max(2.75rem,calc(env(safe-area-inset-top)+1.75rem))] pb-8 text-center sm:hidden">
          <div className="relative mb-4">
            <div className="absolute inset-0 rounded-[1.75rem] bg-blue-500/40 blur-2xl" />
            <div className="relative flex size-[5.5rem] items-center justify-center rounded-[1.75rem] bg-white/10 p-3 shadow-xl shadow-black/30 ring-1 ring-white/20 backdrop-blur">
              <BrandLogo className="size-full object-contain drop-shadow-lg" />
            </div>
          </div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-blue-200/80">1Bataan</p>
          <h1 className="mt-1 text-[1.75rem] font-bold leading-tight tracking-tight">I-Patroller</h1>
          <p className="mt-1.5 max-w-[17rem] text-sm leading-snug text-blue-100/70">
            Provincial patrol and public-safety command
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2">
            {MODULES.map(({ icon: ModuleIcon, title }) => (
              <span
                key={title}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1.5 text-xs font-medium text-blue-50 ring-1 ring-inset ring-white/15 backdrop-blur"
              >
                <ModuleIcon className="size-3.5 text-sky-300" />
                {title}
              </span>
            ))}
          </div>
        </div>

        <div className="flex w-full flex-1 flex-col overflow-hidden rounded-t-[1.75rem] bg-white text-slate-900 shadow-[0_-12px_40px_-12px_rgba(0,0,0,0.5)] sm:max-w-[1000px] sm:flex-none sm:rounded-3xl sm:shadow-2xl sm:shadow-black/40 sm:ring-1 sm:ring-white/10 lg:grid lg:grid-cols-[1fr_1.05fr]">
          {/* Brand side (desktop) */}
          <section className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-800 p-10 text-white lg:flex">
            <div className="pointer-events-none absolute -right-24 -top-24 size-72 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute -bottom-28 -left-16 size-72 rounded-full bg-sky-300/20 blur-3xl" />

            <div className="relative">
              <div className="mb-8 inline-flex size-28 items-center justify-center rounded-3xl bg-white/15 p-3 shadow-lg ring-1 ring-white/25 backdrop-blur">
                <BrandLogo className="size-full object-contain drop-shadow-xl" />
              </div>
              <h1 className="text-3xl font-bold leading-tight tracking-tight">
                Provincial patrol and public-safety command.
              </h1>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-blue-100">
                The unified monitoring system of the Provincial Government of Bataan.
              </p>
            </div>

            <div className="relative mt-10 grid grid-cols-3 gap-3">
              {MODULES.map(({ icon: ModuleIcon, title, description }) => (
                <div key={title} className="rounded-2xl bg-white/10 p-3.5 ring-1 ring-inset ring-white/15 backdrop-blur">
                  <ModuleIcon className="mb-2.5 size-5 text-sky-200" />
                  <p className="text-sm font-semibold leading-tight">{title}</p>
                  <p className="mt-0.5 text-xs leading-snug text-blue-100/80">{description}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Form side */}
          <section className="flex flex-1 flex-col px-6 pt-7 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:justify-center sm:px-12 sm:py-14">
            {/* Tablet logo */}
            <div className="mb-6 hidden flex-col items-center gap-2 sm:flex lg:hidden">
              <div className="flex size-20 items-center justify-center rounded-2xl bg-blue-50 p-2 ring-1 ring-blue-100">
                <BrandLogo className="size-full object-contain" />
              </div>
            </div>

            <div className="mb-6 sm:mb-8 sm:text-center lg:text-left">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">Welcome back</h2>
              <p className="mt-1.5 text-sm text-muted-foreground">Sign in to continue to the provincial dashboard.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
              {/* Username field */}
              <div className="group space-y-2">
                <Label htmlFor="username" className="text-sm font-medium text-slate-700">
                  Username
                </Label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-primary" />
                  <Input
                    id="username"
                    name="username"
                    type="text"
                    value={formData.username}
                    onChange={handleChange}
                    required
                    className="h-12 rounded-xl bg-slate-50/60 pl-11 text-base focus-visible:bg-white"
                    placeholder="Enter your username"
                    autoComplete="username"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    autoFocus={autoFocusUsername}
                  />
                </div>
              </div>

              {/* Password field */}
              <div className="group space-y-2">
                <Label htmlFor="password" className="text-sm font-medium text-slate-700">
                  Password
                </Label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-4 top-1/2 size-[18px] -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-primary" />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={formData.password}
                    onChange={handleChange}
                    required
                    className="h-12 rounded-xl bg-slate-50/60 pl-11 pr-12 text-base focus-visible:bg-white"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-1.5 top-1/2 size-9 -translate-y-1/2 text-slate-400 hover:text-slate-700 sm:right-2 sm:size-8"
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </Button>
                </div>
              </div>

              {/* Keep me logged in */}
              <label htmlFor="keepLoggedIn" className="group flex min-h-10 w-fit cursor-pointer items-center gap-2.5">
                <span className="relative flex items-center">
                  <input
                    type="checkbox"
                    id="keepLoggedIn"
                    name="keepLoggedIn"
                    checked={formData.keepLoggedIn}
                    onChange={handleChange}
                    className="peer size-5 cursor-pointer sm:size-4 appearance-none rounded border border-input bg-white shadow-xs transition-all checked:border-primary checked:bg-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20"
                  />
                  <Check
                    className="pointer-events-none absolute left-1/2 top-1/2 size-3.5 -translate-x-1/2 sm:size-3 -translate-y-1/2 text-white opacity-0 transition-opacity peer-checked:opacity-100"
                    strokeWidth={3.5}
                  />
                </span>
                <span className="text-sm text-slate-600 transition-colors group-hover:text-slate-900">Keep me signed in</span>
              </label>

              {/* Inline error message */}
              {error && (
                <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-rose-700">
                  <AlertTriangle className="mt-0.5 size-4 shrink-0 text-rose-500" />
                  <p className="text-sm font-medium leading-snug">{error}</p>
                </div>
              )}

              {/* Login button */}
              <Button
                type="submit"
                size="lg"
                disabled={isLoading}
                className="group h-[52px] w-full rounded-xl text-base font-semibold shadow-lg sm:h-12 sm:font-medium shadow-blue-600/25"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="animate-spin" />
                    <span>Signing in…</span>
                  </>
                ) : (
                  <>
                    <span>Sign in</span>
                    <ArrowRight className="transition-transform group-hover:translate-x-0.5" />
                  </>
                )}
              </Button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-2.5 text-center text-xs text-emerald-800 sm:mt-8 sm:rounded-none sm:border-t sm:bg-transparent sm:px-0 sm:pt-6 sm:pb-0 sm:text-muted-foreground lg:justify-start lg:text-left">
              <ShieldCheck className="size-4 shrink-0 text-emerald-600" />
              <span>Authorized personnel only. Activity is logged.</span>
            </div>

            {/* Mobile footer */}
            <p className="mt-auto pt-6 text-center text-[11px] text-slate-400 sm:hidden">
              © 2025 IPatroller System · Bataan Provincial Government
            </p>
          </section>
        </div>
      </main>

      {/* ── Footer ──────────────────────────────────────────── */}
      <footer className="relative z-10 hidden flex-col items-center justify-between gap-1 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] text-center text-xs text-slate-400 sm:flex sm:flex-row sm:gap-2 sm:px-10 sm:py-5">
        <p>© 2025 IPatroller System · Bataan Provincial Government</p>
        <span className="flex items-center gap-1.5">
          <ShieldCheck className="size-3.5" />
          Protected access
        </span>
      </footer>

      <style dangerouslySetInnerHTML={{ __html: `
        /* Hide browser-native password reveal buttons */
        input::-ms-reveal,
        input::-ms-clear {
          display: none;
        }
        input::-webkit-contacts-auto-fill-button,
        input::-webkit-credentials-auto-fill-button {
          visibility: hidden;
          display: none !important;
          pointer-events: none;
          position: absolute;
          right: 0;
        }
      `}} />
    </div>
  );
}
