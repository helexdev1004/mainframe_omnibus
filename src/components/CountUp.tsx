"use client";

import { useEffect, useRef } from "react";

// the first number in a text, with any thousands separator: "1,000", "1.000", "1 000", "45"
const NUMBER = /\d{1,3}(?:[,.   ]\d{3})+|\d+/;

/**
 * A text whose number counts up from zero once, a moment after the page
 * shows ("1,000 interviews"), written with the separator the text itself
 * uses. The static page carries the final text; nothing moves for those
 * who ask for reduced motion.
 */
export default function CountUp({
  text,
  delay = 0.6,
  duration = 1.6,
}: {
  text: string;
  /** seconds before counting starts */
  delay?: number;
  duration?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const node = ref.current;
    const match = text.match(NUMBER);
    if (!node || !match || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const separator = match[0].match(/\D/)?.[0] ?? "";
    const target = Number(match[0].replace(/\D/g, ""));
    const before = text.slice(0, match.index);
    const after = text.slice((match.index ?? 0) + match[0].length);
    const write = (value: number) => {
      const digits = String(value);
      const grouped = separator ? digits.replace(/\B(?=(\d{3})+(?!\d))/g, separator) : digits;
      node.textContent = before + grouped + after;
    };

    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      start ||= now + delay * 1000;
      const t = Math.min(Math.max((now - start) / (duration * 1000), 0), 1);
      write(Math.round(target * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    write(0);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      node.textContent = text;
    };
  }, [text, delay, duration]);

  // an invisible copy of the final text (drawn by CSS from data-final, so it
  // is not part of the page's text) holds the width, so nothing shifts
  return (
    <span className="count-up" data-final={text}>
      <span ref={ref}>{text}</span>
    </span>
  );
}
