import React from 'react';

/**
 * Full-screen loader shown while sign-in and the first page are being prepared.
 * Phones get a minimalist blue & white version; larger screens keep the original.
 */
export default function LoadingScreen() {
  return (
    <>
      <PhoneLoadingScreen />
      <DesktopLoadingScreen />
    </>
  );
}

/**
 * Phone loader (minimalist): white screen, logo, name and a thin blue progress line.
 */
function PhoneLoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex min-h-[100dvh] flex-col items-center justify-center bg-white px-8 md:hidden"
    >
      <div className="flex flex-col items-center">
        <img src="/images/Ipatroller_Logo.png" alt="" className="ipm-breathe size-24 object-contain" />
        <p className="mt-6 text-lg font-bold tracking-tight text-neutral-900">I-Patroller</p>
        <p className="mt-1 text-sm text-neutral-500">Loading your workspace…</p>
        <div className="mt-6 h-1 w-36 overflow-hidden rounded-full bg-[#E6EBF3]">
          <div className="ipm-bar h-full w-1/3 rounded-full bg-[#2563EB]" />
        </div>
      </div>

      <p className="absolute inset-x-0 bottom-[calc(1.5rem+env(safe-area-inset-bottom))] text-center text-[11px] text-neutral-400">
        Provincial Government of Bataan
      </p>

      <span className="sr-only">Loading I-Patroller, please wait.</span>

      <style>{`
        @keyframes ipm-bar { 0% { transform: translateX(-110%); } 100% { transform: translateX(330%); } }
        @keyframes ipm-breathe { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
        @media (prefers-reduced-motion: no-preference) {
          .ipm-bar { animation: ipm-bar 1.2s cubic-bezier(0.65, 0, 0.35, 1) infinite; }
          .ipm-breathe { animation: ipm-breathe 2s ease-in-out infinite; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ipm-bar { width: 100%; }
        }
      `}</style>
    </div>
  );
}

/**
 * Desktop/tablet loader: soft blue background, glass surfaces, blue (#2459ED) glow.
 */
function DesktopLoadingScreen() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-[#F5F7FC] px-6 max-md:hidden dark:bg-slate-950"
    >
      {/* Background: blue light from above and below + fading dot grid */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-[#3B82F6]/20 blur-[110px] dark:bg-blue-600/20" />
        <div className="absolute -bottom-48 left-1/2 h-[26rem] w-[34rem] -translate-x-1/2 rounded-full bg-indigo-300/25 blur-[120px] dark:bg-indigo-700/20" />
        <div className="ipl-dots absolute inset-0 opacity-60 dark:opacity-25" />
      </div>

      <div className="relative z-10 flex flex-col items-center">
        {/* Logo in a glass disc with a spinning blue ring */}
        <div className="relative size-40 sm:size-44">
          <div className="ipl-glow absolute inset-2 rounded-full bg-[#3B82F6]/30 blur-2xl" />
          <div className="absolute inset-0 rounded-full border-[3px] border-[#DBEAFE] dark:border-slate-800" />
          <div className="ipl-ring absolute inset-0 rounded-full" />
          <div className="ipl-float absolute inset-[14px] flex items-center justify-center rounded-full bg-white/85 shadow-[inset_0_2px_4px_rgba(255,255,255,0.9),0_18px_40px_-14px_rgba(36,89,237,0.45),0_2px_6px_-2px_rgba(15,23,42,0.08)] ring-1 ring-white backdrop-blur-xl dark:bg-slate-900/80 dark:ring-slate-700/60">
            <img
              src="/images/Ipatroller_Logo.png"
              alt="I-Patroller"
              className="size-[86%] object-contain drop-shadow-[0_4px_8px_rgba(36,89,237,0.25)]"
            />
          </div>
        </div>

        {/* Name and status */}
        <p className="mt-10 text-[11px] font-bold uppercase tracking-[0.3em] text-[#2459ED] dark:text-blue-400">I-Patroller</p>
        <h1 className="mt-2 text-center text-2xl font-extrabold tracking-tight text-slate-900 sm:text-[1.7rem] dark:text-slate-50">
          Getting things ready
        </h1>
        <p className="mt-1.5 flex items-baseline text-sm font-medium text-slate-500 dark:text-slate-400">
          Loading your workspace
          <span aria-hidden="true" className="ml-0.5 inline-flex w-4">
            <span className="ipl-dot">.</span>
            <span className="ipl-dot [animation-delay:0.2s]">.</span>
            <span className="ipl-dot [animation-delay:0.4s]">.</span>
          </span>
        </p>

        {/* Progress */}
        <div className="mt-7 h-1.5 w-52 overflow-hidden rounded-full bg-[#DBEAFE] dark:bg-slate-800">
          <div className="ipl-bar h-full w-2/5 rounded-full bg-gradient-to-r from-[#3B82F6] via-[#2459ED] to-indigo-500 shadow-[0_0_10px_rgba(36,89,237,0.55)]" />
        </div>
      </div>

      {/* Footer */}
      <div className="absolute inset-x-0 bottom-[calc(1.75rem+env(safe-area-inset-bottom))] z-10 flex flex-col items-center gap-1 text-center">
        <span className="h-px w-10 bg-gradient-to-r from-transparent via-slate-300 to-transparent dark:via-slate-700" />
        <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-slate-400 dark:text-slate-500">
          Provincial Government of Bataan
        </p>
      </div>

      <span className="sr-only">Loading I-Patroller, please wait.</span>

      <style>{`
        .ipl-dots {
          background-image: radial-gradient(rgba(36, 89, 237, 0.14) 1px, transparent 1.2px);
          background-size: 22px 22px;
          -webkit-mask-image: radial-gradient(ellipse 60% 50% at 50% 45%, #000 20%, transparent 75%);
          mask-image: radial-gradient(ellipse 60% 50% at 50% 45%, #000 20%, transparent 75%);
        }
        /* Blue arc, cut to a 3px ring */
        .ipl-ring {
          background: conic-gradient(from 0deg, transparent 0deg, transparent 200deg, rgba(59, 130, 246, 0.35) 260deg, #2459ED 340deg, #60A5FA 360deg);
          -webkit-mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px));
          mask: radial-gradient(farthest-side, transparent calc(100% - 3px), #000 calc(100% - 3px));
          filter: drop-shadow(0 0 6px rgba(36, 89, 237, 0.55));
        }
        @keyframes ipl-spin { to { transform: rotate(360deg); } }
        @keyframes ipl-float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-4px); } }
        @keyframes ipl-glow { 0%, 100% { opacity: 0.55; transform: scale(0.96); } 50% { opacity: 1; transform: scale(1.06); } }
        @keyframes ipl-bar { 0% { transform: translateX(-110%); } 100% { transform: translateX(260%); } }
        @keyframes ipl-dot { 0%, 20% { opacity: 0.2; } 50% { opacity: 1; } 100% { opacity: 0.2; } }
        @media (prefers-reduced-motion: no-preference) {
          .ipl-ring { animation: ipl-spin 1.1s linear infinite; }
          .ipl-float { animation: ipl-float 3.2s ease-in-out infinite; }
          .ipl-glow { animation: ipl-glow 2.6s ease-in-out infinite; }
          .ipl-bar { animation: ipl-bar 1.4s cubic-bezier(0.65, 0, 0.35, 1) infinite; }
          .ipl-dot { animation: ipl-dot 1.4s ease-in-out infinite; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ipl-bar { width: 100%; opacity: 0.6; }
        }
      `}</style>
    </div>
  );
}
