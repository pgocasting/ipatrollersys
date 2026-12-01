// Shared color "tones" so every page uses the same palette for icons,
// stat cards, progress bars and status chips.
export const TONES = {
  blue:    { icon: "bg-blue-50 text-blue-600 ring-blue-100",          text: "text-blue-600",    bar: "bg-blue-500",    soft: "bg-blue-50 text-blue-700 border-blue-200" },
  emerald: { icon: "bg-emerald-50 text-emerald-600 ring-emerald-100", text: "text-emerald-600", bar: "bg-emerald-500", soft: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  amber:   { icon: "bg-amber-50 text-amber-600 ring-amber-100",       text: "text-amber-600",   bar: "bg-amber-500",   soft: "bg-amber-50 text-amber-700 border-amber-200" },
  rose:    { icon: "bg-rose-50 text-rose-600 ring-rose-100",          text: "text-rose-600",    bar: "bg-rose-500",    soft: "bg-rose-50 text-rose-700 border-rose-200" },
  violet:  { icon: "bg-violet-50 text-violet-600 ring-violet-100",    text: "text-violet-600",  bar: "bg-violet-500",  soft: "bg-violet-50 text-violet-700 border-violet-200" },
  indigo:  { icon: "bg-indigo-50 text-indigo-600 ring-indigo-100",    text: "text-indigo-600",  bar: "bg-indigo-500",  soft: "bg-indigo-50 text-indigo-700 border-indigo-200" },
  slate:   { icon: "bg-slate-100 text-slate-600 ring-slate-200",      text: "text-slate-700",   bar: "bg-slate-500",   soft: "bg-slate-100 text-slate-700 border-slate-200" },
};

export const tone = (name) => TONES[name] || TONES.slate;
