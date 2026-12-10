// Phone-only round action button (icon only) that can be dragged anywhere.
// - When let go it snaps to the nearest left or right edge, so it never stays
//   in the middle of the screen covering content.
// - After a few seconds without being touched it fades to semi-transparent;
//   touching it brings it back to full color.
// - Its position is remembered per button (storageKey) on this device.
// A short tap runs onClick; a drag never does.
// dot: shows a small amber dot (e.g. unsaved changes); dotLabel is read by screen readers.
import React, { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const SIZE = 54; // button diameter (px)
const EDGE = 12; // gap from the screen edge when snapped
const TOP_LIMIT = 76; // keep clear of the page header title
const BOTTOM_LIMIT = 100; // keep clear of the bottom navigation bar
const DRAG_THRESHOLD = 6; // px of movement before a touch counts as a drag
const IDLE_MS = 2500; // fade out after this long without a touch

const clampY = (y) => {
  const max = window.innerHeight - SIZE - BOTTOM_LIMIT;
  return Math.min(Math.max(y, TOP_LIMIT), Math.max(TOP_LIMIT, max));
};

function readPosition(storageKey) {
  try {
    const saved = JSON.parse(localStorage.getItem(`fab-pos:${storageKey}`) || "null");
    if (saved && (saved.side === "left" || saved.side === "right") && typeof saved.y === "number") return saved;
  } catch {
    /* storage unavailable */
  }
  return null;
}

export default function DraggableFab({ id, icon: Icon, label, onClick, disabled = false, loading = false, dot = false, dotLabel, storageKey, className }) {
  const [pos, setPos] = useState(() => {
    const defaultY = typeof window === "undefined" ? 400 : window.innerHeight - SIZE - BOTTOM_LIMIT - 12;
    const saved = storageKey ? readPosition(storageKey) : null;
    return { side: saved?.side || "right", y: clampY(saved?.y ?? defaultY) };
  });
  const [drag, setDrag] = useState(null); // { x, y } while dragging
  const [awake, setAwake] = useState(true);
  const gesture = useRef(null);
  const idleTimer = useRef(null);

  const wake = useCallback(() => {
    setAwake(true);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setAwake(false), IDLE_MS);
  }, []);

  useEffect(() => {
    wake();
    return () => clearTimeout(idleTimer.current);
  }, [wake]);

  // Stay on screen when the phone rotates or the browser bar resizes the view
  useEffect(() => {
    const onResize = () => setPos((p) => ({ ...p, y: clampY(p.y) }));
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const onPointerDown = (e) => {
    wake();
    const rect = e.currentTarget.getBoundingClientRect();
    gesture.current = {
      id: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top,
      dragging: false,
    };
    try {
      e.currentTarget.setPointerCapture?.(e.pointerId);
    } catch {
      /* pointer already gone */
    }
  };

  const onPointerMove = (e) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    if (!g.dragging && Math.hypot(e.clientX - g.startX, e.clientY - g.startY) < DRAG_THRESHOLD) return;
    g.dragging = true;
    const x = Math.min(Math.max(e.clientX - g.offsetX, 0), window.innerWidth - SIZE);
    const y = Math.min(Math.max(e.clientY - g.offsetY, 0), window.innerHeight - SIZE);
    setDrag({ x, y });
  };

  const finish = (e, cancelled = false) => {
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    wake();
    if (g.dragging) {
      // Snap to the closer side; never rest in the middle
      const x = drag ? drag.x : 0;
      const next = {
        side: x + SIZE / 2 < window.innerWidth / 2 ? "left" : "right",
        y: clampY(drag ? drag.y : pos.y),
      };
      setPos(next);
      setDrag(null);
      if (storageKey) {
        try {
          localStorage.setItem(`fab-pos:${storageKey}`, JSON.stringify(next));
        } catch {
          /* storage unavailable */
        }
      }
    } else if (!cancelled && !disabled && !loading) {
      try {
        navigator.vibrate?.(8);
      } catch {
        /* not supported */
      }
      onClick?.();
    }
  };

  const style = drag
    ? { left: drag.x, top: drag.y }
    : { top: pos.y, left: pos.side === "left" ? EDGE : window.innerWidth - SIZE - EDGE }; // always "left" so the snap animates

  return (
    <button
      id={id}
      type="button"
      aria-label={label}
      title={label}
      aria-disabled={disabled || loading || undefined}
      data-dot={dot || undefined}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={(e) => finish(e)}
      onPointerCancel={(e) => finish(e, true)}
      onKeyDown={(e) => {
        if ((e.key === "Enter" || e.key === " ") && !disabled && !loading) {
          e.preventDefault();
          onClick?.();
        }
      }}
      onFocus={wake}
      style={{ ...style, width: SIZE, height: SIZE, touchAction: "none" }}
      className={cn(
        "fixed z-40 flex select-none items-center justify-center rounded-full text-white outline-none md:hidden",
        "bg-[#111111] shadow-[0_4px_12px_-4px_rgba(0,0,0,0.35)]",
        "focus-visible:ring-2 focus-visible:ring-[#2563EB]/50 focus-visible:ring-offset-2",
        drag
          ? "scale-105 cursor-grabbing opacity-100 transition-[transform] duration-100"
          : "cursor-grab transition-[top,left,opacity,transform] duration-300 ease-out active:scale-95",
        !drag && (awake ? "opacity-100" : "opacity-40"),
        (disabled || loading) && "saturate-50",
        "motion-reduce:transition-none",
        className
      )}
    >
      {loading ? <Loader2 className="size-6 animate-spin" /> : Icon && <Icon strokeWidth={2.3} className="size-6" />}
      {dot && <span aria-hidden="true" className="absolute right-0.5 top-0.5 size-3 rounded-full bg-amber-500 ring-2 ring-white" />}
      <span className="sr-only">{dot && dotLabel ? `${label} (${dotLabel})` : label}</span>
    </button>
  );
}
