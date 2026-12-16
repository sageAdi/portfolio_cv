import { useEffect, useState } from "react";

interface Props {
  roles: string[];
  typeMs?: number;
  deleteMs?: number;
  holdMs?: number;
}

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

/**
 * Types each role out, holds it, deletes it, then moves to the next, looping.
 * Server-renders the first role in full, and stays on it under reduced motion.
 * The animated text is hidden from assistive tech; the caller provides a
 * plain-text alternative.
 */
export default function TypingRoles({ roles, typeMs = 70, deleteMs = 40, holdMs = 1500 }: Props) {
  const [index, setIndex] = useState(0);
  const [length, setLength] = useState(roles[0]?.length ?? 0);
  const [deleting, setDeleting] = useState(false);
  const [animate, setAnimate] = useState(false);

  useEffect(() => {
    const query = window.matchMedia(reducedMotionQuery);
    const update = () => setAnimate(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!animate || roles.length === 0) return;
    const role = roles[index];

    let delay: number;
    let step: () => void;
    if (!deleting && length === role.length) {
      delay = holdMs;
      step = () => setDeleting(true);
    } else if (deleting && length === 0) {
      delay = typeMs;
      step = () => {
        setDeleting(false);
        setIndex((index + 1) % roles.length);
      };
    } else {
      delay = deleting ? deleteMs : typeMs;
      step = () => setLength(length + (deleting ? -1 : 1));
    }

    const timer = window.setTimeout(step, delay);
    return () => window.clearTimeout(timer);
  }, [animate, roles, index, length, deleting, typeMs, deleteMs, holdMs]);

  // Without animation, always show a whole role.
  const text = animate ? (roles[index] ?? "").slice(0, length) : (roles[index] ?? "");

  return (
    <span aria-hidden="true">
      <span data-testid="typed-role">{text}</span>
      {animate && <span className="ml-0.5 animate-pulse text-sky">|</span>}
    </span>
  );
}
