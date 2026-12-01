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
  {
    icon: Car,
    title: "I-Patroller operations",
    description: "Daily patrol compliance across all 12 municipalities.",
  },
  {
    icon: Building2,
    title: "Command Center",
    description: "Barangay weekly reports and concern tracking.",
  },
  {
    icon: Siren,
    title: "Public-safety incidents",
    description: "Incident logs, actions taken and provincial reports.",
  },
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
    <div className="flex min-h-screen w-full bg-white lg:h-screen">
      {/* ── Brand panel (desktop) ───────────────────────────── */}
      <aside className="relative hidden w-[46%] max-w-[640px] flex-col justify-between overflow-hidden bg-slate-950 p-10 text-white lg:flex xl:p-14">
        {/* Background: glow + subtle grid */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-blue-950 via-slate-950 to-slate-950" />
        <div className="pointer-events-none absolute -left-32 -top-32 size-[28rem] rounded-full bg-blue-600/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-40 right-0 size-[24rem] rounded-full bg-indigo-500/15 blur-3xl" />
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #fff 1px, transparent 1px), linear-gradient(to bottom, #fff 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage: "radial-gradient(ellipse at top left, #000 30%, transparent 75%)",
            WebkitMaskImage: "radial-gradient(ellipse at top left, #000 30%, transparent 75%)",
          }}
        />

        {/* Top: brand */}
        <div className="relative flex items-center gap-3">
          <div className="flex size-12 items-center justify-center rounded-xl bg-white/10 p-1.5 ring-1 ring-white/15 backdrop-blur">
            <BrandLogo className="size-full object-contain" />
          </div>
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-200/80">1Bataan</p>
            <p className="text-lg font-bold leading-tight">I-Patroller</p>
          </div>
        </div>

        {/* Middle: headline + modules */}
        <div className="relative max-w-md space-y-10">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-blue-100">
              <span className="size-1.5 animate-pulse rounded-full bg-emerald-400" />
              Secure government portal
            </span>
            <h1 className="text-3xl font-bold leading-tight tracking-tight xl:text-4xl">
              Provincial patrol and public-safety command, in one place.
            </h1>
            <p className="text-sm leading-relaxed text-slate-300">
              The unified monitoring system of the Provincial Government of Bataan.
            </p>
          </div>

          <ul className="space-y-5">
            {MODULES.map(({ icon: ModuleIcon, title, description }) => (
              <li key={title} className="flex items-start gap-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-300 ring-1 ring-inset ring-blue-400/20">
                  <ModuleIcon className="size-5" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-white">{title}</p>
                  <p className="text-sm text-slate-400">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom: footer */}
        <div className="relative flex items-center justify-between gap-4 text-xs text-slate-400">
          <p>© 2025 IPatroller System · Bataan Provincial Government</p>
          <span className="flex items-center gap-1.5">
            <ShieldCheck className="size-3.5" />
            Protected access
          </span>
        </div>
      </aside>

      {/* ── Sign-in panel ───────────────────────────────────── */}
      <main className="relative flex flex-1 flex-col items-center justify-center overflow-y-auto bg-white px-5 py-10 sm:px-8">
        {/* Soft background accents (mobile/tablet) */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-64 bg-gradient-to-b from-blue-50 to-transparent lg:hidden" />

        <div className="relative w-full max-w-sm">
          {/* Mobile brand header */}
          <div className="mb-8 flex flex-col items-center text-center lg:hidden">
            <BrandLogo className="mb-3 size-24 object-contain drop-shadow-lg" />
            <p className="text-[11px] font-semibold uppercase tracking-widest text-slate-400">1Bataan</p>
            <p className="text-xl font-bold text-slate-900">I-Patroller</p>
          </div>

          {/* Desktop logo */}
          <BrandLogo className="mb-8 hidden size-20 object-contain drop-shadow-lg lg:block" />

          <div className="mb-8 space-y-1.5 text-center lg:text-left">
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Welcome back</h2>
            <p className="text-sm text-muted-foreground">Sign in to continue to the provincial dashboard.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Username field */}
            <div className="group space-y-2">
              <Label htmlFor="username" className="text-sm font-medium text-slate-700">
                Username
              </Label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-primary" />
                <Input
                  id="username"
                  name="username"
                  type="text"
                  value={formData.username}
                  onChange={handleChange}
                  required
                  className="h-11 rounded-xl pl-10"
                  placeholder="Enter your username"
                  autoComplete="username"
                  autoFocus
                />
              </div>
            </div>

            {/* Password field */}
            <div className="group space-y-2">
              <Label htmlFor="password" className="text-sm font-medium text-slate-700">
                Password
              </Label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-slate-400 transition-colors group-focus-within:text-primary" />
                <Input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  required
                  className="h-11 rounded-xl pl-10 pr-12"
                  placeholder="Enter your password"
                  autoComplete="current-password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </div>

            {/* Keep me logged in */}
            <label htmlFor="keepLoggedIn" className="group flex w-fit cursor-pointer items-center gap-2.5">
              <span className="relative flex items-center">
                <input
                  type="checkbox"
                  id="keepLoggedIn"
                  name="keepLoggedIn"
                  checked={formData.keepLoggedIn}
                  onChange={handleChange}
                  className="peer size-4 cursor-pointer appearance-none rounded border border-input bg-white shadow-xs transition-all checked:border-primary checked:bg-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/20"
                />
                <Check
                  className="pointer-events-none absolute left-1/2 top-1/2 size-3 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 transition-opacity peer-checked:opacity-100"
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
            <Button type="submit" size="lg" disabled={isLoading} className="group w-full">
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

          <div className="mt-8 flex items-center justify-center gap-2 border-t pt-6 text-xs text-muted-foreground lg:justify-start">
            <ShieldCheck className="size-3.5 text-emerald-600" />
            <span>Authorized personnel only. Activity is logged.</span>
          </div>

          {/* Mobile footer */}
          <p className="mt-6 text-center text-xs text-slate-400 lg:hidden">
            © 2025 IPatroller System · Bataan Provincial Government
          </p>
        </div>
      </main>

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
