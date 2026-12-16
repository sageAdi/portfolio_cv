import { useEffect, useRef, type ReactNode } from "react";

// Tilt only for a mouse-like pointer, and never when the visitor prefers reduced motion.
const TILT_QUERY = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)";
const MAX_DEGREES = 8;

/** Subtly tilts its children in 3D towards the pointer while it hovers over them. */
export default function Tilt({ children }: { children?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const media = window.matchMedia(TILT_QUERY);

    const reset = () => {
      el.style.transform = "";
    };
    const onMove = (event: PointerEvent) => {
      if (!media.matches || event.pointerType !== "mouse") return;
      const rect = el.getBoundingClientRect();
      // -0.5 … 0.5 from the centre of the element.
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      el.style.transform = `perspective(800px) rotateX(${(-y * 2 * MAX_DEGREES).toFixed(2)}deg) rotateY(${(x * 2 * MAX_DEGREES).toFixed(2)}deg)`;
    };

    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerleave", reset);
    el.addEventListener("pointercancel", reset);
    media.addEventListener("change", reset);
    return () => {
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerleave", reset);
      el.removeEventListener("pointercancel", reset);
      media.removeEventListener("change", reset);
      reset();
    };
  }, []);

  return (
    <div ref={ref} className="transition-transform duration-200 ease-out">
      {children}
    </div>
  );
}
