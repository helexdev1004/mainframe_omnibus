"use client";

import { useEffect, useRef, useState } from "react";

/**
 * "How it works" as a tour: the steps listed on one side, one large
 * illustration on the other. The tour moves on by itself while the section
 * is in view – the rail beside the current step fills until the next one –
 * and holds while the pointer is over it or focus is in it. Choosing a step
 * shows it and ends the tour; so does asking for reduced motion.
 */
const STEP_MS = 5200;

export default function StepTour({
  steps,
  art,
  label,
  stepWord,
}: {
  steps: { title: string; body: string }[];
  /** one illustration per step, in the same order */
  art: React.ReactNode[];
  /** the list's accessible name */
  label: string;
  /** "Step", shown before each number */
  stepWord: string;
}) {
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const [over, setOver] = useState(false);
  const [inView, setInView] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const fill = useRef<HTMLSpanElement>(null);
  const clock = useRef(0);
  const running = auto && inView && !over;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setAuto(false);
    const node = root.current;
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), {
      threshold: 0.35,
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  // the current step's rail: empty while the tour runs, full once it ends
  useEffect(() => {
    if (fill.current) fill.current.style.transform = `scaleY(${auto ? clock.current / STEP_MS : 1})`;
  }, [active, auto]);

  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let frame = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      clock.current += Math.min(now - last, 100);
      last = now;
      if (clock.current >= STEP_MS) {
        clock.current = 0;
        setActive((step) => (step + 1) % steps.length);
      }
      if (fill.current) fill.current.style.transform = `scaleY(${clock.current / STEP_MS})`;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [running, steps.length]);

  const choose = (index: number) => {
    clock.current = 0;
    setAuto(false);
    setActive(index);
  };

  return (
    <div
      ref={root}
      className="tour"
      onPointerEnter={(event) => event.pointerType === "mouse" && setOver(true)}
      onPointerLeave={(event) => event.pointerType === "mouse" && setOver(false)}
      onFocus={() => setOver(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOver(false);
      }}
    >
      <ol className="tour-steps" aria-label={label}>
        {steps.map((step, index) => (
          <li key={step.title}>
            <button
              type="button"
              className="tour-step"
              aria-current={index === active ? "step" : undefined}
              onClick={() => choose(index)}
            >
              <span aria-hidden className="tour-rail">
                <span className="tour-rail-fill" ref={index === active ? fill : undefined} />
              </span>
              <span className="hiw-step">
                {stepWord} {String(index + 1).padStart(2, "0")}
              </span>
              <span className="tour-title">{step.title}</span>
              <span className="tour-body">
                <span>{step.body}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>

      {/* the illustrations, one over another; the current one shows */}
      <div aria-hidden className="tour-stage">
        {art.map((piece, index) => (
          <div key={index} className="tour-art" data-active={index === active || undefined}>
            <span className="tour-numeral">{index + 1}</span>
            {piece}
          </div>
        ))}
      </div>
    </div>
  );
}
