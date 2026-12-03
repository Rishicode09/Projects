"use client";
import type { CSSProperties, ReactNode } from "react";

/**
 * Shelf card that glides the page down to its shelf's table.
 * Starts fast and eases out gently; longer distances move faster so the trip never drags.
 */
export function ShelfLink({ target, className, style, children }: { target: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <a href={`#${target}`} className={className} style={style} onClick={(e) => { e.preventDefault(); glideTo(target); }}>
      {children}
    </a>
  );
}

function glideTo(id: string) {
  const el = document.getElementById(id);
  if (!el) return;
  history.replaceState(null, "", `#${id}`);
  const start = window.scrollY;
  const max = document.documentElement.scrollHeight - window.innerHeight;
  const end = Math.max(0, Math.min(el.getBoundingClientRect().top + start - 20, max));
  const distance = end - start;
  const arrive = () => {
    el.focus({ preventScroll: true });
    el.classList.remove("arrived");
    void el.offsetWidth; // restart the highlight if it's clicked twice
    el.classList.add("arrived");
  };
  if (Math.abs(distance) < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    window.scrollTo(0, end);
    return arrive();
  }
  // 0.45 s for a short hop, up to 1.1 s for the bottom of the page.
  const duration = Math.min(1100, 450 + Math.abs(distance) * 0.3);
  const easeOut = (t: number) => 1 - Math.pow(1 - t, 4); // quick start, soft landing
  const t0 = performance.now();
  let stopped = false;
  const stop = () => { stopped = true; };
  window.addEventListener("wheel", stop, { once: true, passive: true }); // the user can grab the page back mid-glide
  window.addEventListener("touchstart", stop, { once: true, passive: true });
  const step = (now: number) => {
    if (stopped) return;
    const t = Math.min(1, (now - t0) / duration);
    window.scrollTo(0, start + distance * easeOut(t));
    if (t < 1) return requestAnimationFrame(step);
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchstart", stop);
    arrive();
  };
  requestAnimationFrame(step);
}
