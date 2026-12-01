import * as React from "react";
import { Check, ChevronDown, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Typeable dropdown (combobox).
 * - Click to see every option, or type to filter.
 * - Enter / click picks an option; typed text that matches nothing is kept as a custom value.
 * - Optional `suggestion` is shown first with a "Suggested" tag (auto-detected value).
 *
 * Props: value, onChange(value), options[], placeholder, suggestion, id, name, className
 */
export function Combobox({
  value = "",
  onChange,
  options = [],
  placeholder = "Select or type…",
  suggestion = "",
  id,
  name,
  className,
  emptyText = "No match — press Enter to use what you typed",
}) {
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState("");
  const [typing, setTyping] = React.useState(false);
  const [highlight, setHighlight] = React.useState(0);
  const inputRef = React.useRef(null);
  const listRef = React.useRef(null);
  const listId = React.useId();

  const uniqueOptions = React.useMemo(() => [...new Set(options.filter(Boolean))], [options]);

  const items = React.useMemo(() => {
    const q = typing ? query.trim().toLowerCase() : "";
    const matches = q ? uniqueOptions.filter((o) => o.toLowerCase().includes(q)) : uniqueOptions;
    const showSuggestion =
      suggestion && suggestion !== value && (!q || suggestion.toLowerCase().includes(q));
    const rest = matches.filter((o) => !(showSuggestion && o === suggestion));
    return [
      ...(showSuggestion ? [{ value: suggestion, suggested: true }] : []),
      ...rest.map((o) => ({ value: o, suggested: false })),
    ];
  }, [uniqueOptions, query, typing, suggestion, value]);

  React.useEffect(() => { setHighlight(0); }, [query, open]);

  // Keep the highlighted option visible while using the arrow keys
  React.useEffect(() => {
    if (!open || !listRef.current) return;
    const el = listRef.current.querySelector(`[data-index="${highlight}"]`);
    el?.scrollIntoView({ block: "nearest" });
  }, [highlight, open]);

  const commit = (next) => {
    setOpen(false);
    setTyping(false);
    setQuery("");
    if (next !== value) onChange?.(next);
  };

  const commitTyped = () => {
    const typed = query.trim();
    if (!typing) { setOpen(false); return; }
    if (!typed) { commit(value); return; }
    // Prefer an existing option with the same text (case-insensitive)
    const exact = uniqueOptions.find((o) => o.toLowerCase() === typed.toLowerCase());
    commit(exact || typed);
  };

  const onKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!open) setOpen(true);
      else setHighlight((h) => Math.min(h + 1, Math.max(items.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setHighlight((h) => Math.max(h - 1, 0));
    } else if (e.key === "Enter") {
      if (!open) return;
      e.preventDefault();
      if (items[highlight] && (!typing || query.trim())) commit(items[highlight].value);
      else commitTyped();
    } else if (e.key === "Escape") {
      if (open) {
        e.preventDefault();
        e.stopPropagation(); // don't close the surrounding dialog
        setOpen(false);
        setTyping(false);
        setQuery("");
      }
    } else if (e.key === "Tab") {
      if (open) commitTyped();
    }
  };

  const displayValue = typing ? query : value;

  return (
    <div className={cn("relative", className)}>
      <input
        ref={inputRef}
        id={id}
        name={name}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        autoComplete="off"
        data-slot="input"
        value={displayValue}
        placeholder={placeholder}
        title={value || undefined}
        onFocus={() => setOpen(true)}
        onClick={() => setOpen(true)}
        onChange={(e) => { setTyping(true); setQuery(e.target.value); setOpen(true); }}
        onBlur={commitTyped}
        onKeyDown={onKeyDown}
        className="h-9 w-full min-w-0 truncate rounded-lg border border-input bg-white py-1 pl-3 pr-16 text-sm shadow-xs outline-none transition-[color,box-shadow,border-color] placeholder:text-muted-foreground hover:border-slate-300 focus-visible:border-ring focus-visible:ring-4 focus-visible:ring-ring/20"
      />

      <div className="absolute inset-y-0 right-1 flex items-center gap-0.5">
        {value && !typing && (
          <button
            type="button"
            tabIndex={-1}
            aria-label="Clear"
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => { commit(""); inputRef.current?.focus(); }}
            className="flex size-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="size-3.5" />
          </button>
        )}
        <button
          type="button"
          tabIndex={-1}
          aria-label={open ? "Close list" : "Open list"}
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => { setOpen((o) => !o); inputRef.current?.focus(); }}
          className="flex size-7 items-center justify-center rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          onMouseDown={(e) => e.preventDefault()} // keep focus in the input while clicking
          className="absolute left-0 right-0 top-full z-50 mt-1 max-h-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1 shadow-elevated"
        >
          {items.length === 0 && (
            <li className="px-3 py-2 text-xs text-muted-foreground">{emptyText}</li>
          )}
          {items.map((item, index) => {
            const selected = item.value === value;
            return (
              <li
                key={`${item.suggested ? "s-" : ""}${item.value}`}
                data-index={index}
                role="option"
                aria-selected={selected}
                onMouseEnter={() => setHighlight(index)}
                onClick={() => commit(item.value)}
                className={cn(
                  "flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-slate-700",
                  index === highlight && "bg-slate-100 text-slate-900",
                  item.suggested && "font-medium"
                )}
              >
                {item.suggested ? (
                  <Sparkles className="size-3.5 shrink-0 text-amber-500" />
                ) : (
                  <Check className={cn("size-3.5 shrink-0 text-primary", !selected && "invisible")} />
                )}
                <span className="min-w-0 flex-1 truncate">{item.value}</span>
                {item.suggested && (
                  <span className="shrink-0 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-inset ring-amber-200">
                    Suggested
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

export default Combobox;
