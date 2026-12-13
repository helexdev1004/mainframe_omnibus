"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { LANGUAGES, LOCALES, pageHref, type Locale, type PageKey } from "@/i18n/config";
import Flag from "./Flag";
import { ChevronDown, Globe } from "./Icons";

/* ------------------------------------------------------------------ */
/* Changing language loads that language's page. So that it feels like  */
/* the page changed in place, the reader's position is carried across:  */
/* which section they were in, and how far through it.                  */
/* ------------------------------------------------------------------ */
const POSITION_KEY = "mainframe:position";

const HEADER = 90; // px kept clear under the fixed header

function rememberPosition() {
  try {
    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section[id]"));
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= HEADER) current = section;
    }
    if (!current) return;
    const box = current.getBoundingClientRect();
    sessionStorage.setItem(
      POSITION_KEY,
      JSON.stringify({ id: current.id, through: (HEADER - box.top) / box.height }),
    );
  } catch {
    // storage unavailable (private mode): the new page simply opens at the top
  }
}

/** Mounted once per page: puts the reader back where they were. */
export function RestorePosition() {
  useLayoutEffect(() => {
    try {
      const saved = sessionStorage.getItem(POSITION_KEY);
      if (!saved) return;
      sessionStorage.removeItem(POSITION_KEY);
      const { id, through } = JSON.parse(saved) as { id: string; through: number };
      const section = document.getElementById(id);
      if (!section || (id === "top" && through < 0.05)) return;
      const box = section.getBoundingClientRect();
      window.scrollTo({
        top: window.scrollY + box.top + through * box.height - HEADER,
        behavior: "instant",
      });
    } catch {
      // nothing to restore
    }
  }, []);
  return null;
}

function LanguageLink({
  locale,
  page,
  current,
  className,
  flagSize,
  children,
}: {
  locale: Locale;
  page: PageKey;
  current: boolean;
  className: string;
  flagSize: number;
  children?: React.ReactNode;
}) {
  const language = LANGUAGES[locale];
  return (
    <a
      href={pageHref(locale, page)}
      hrefLang={locale}
      lang={locale}
      aria-current={current ? "true" : undefined}
      data-current={current || undefined}
      onClick={(event) => {
        rememberPosition();
        // keep what the address says beyond the page: a portal view, a link's token
        event.currentTarget.href = pageHref(locale, page) + window.location.search;
      }}
      className={className}
    >
      <Flag code={language.flag} size={flagSize} />
      {language.label}
      {children}
    </a>
  );
}

/**
 * The language menu: a button showing the current language that opens a
 * list of links to the same page in the other languages.
 */
export default function LanguagePill({
  locale,
  page = "home",
  label,
  placement = "bottom",
  compact = false,
}: {
  locale: Locale;
  /** the page being viewed: the links lead to it in the other languages */
  page?: PageKey;
  /** accessible name, e.g. "Language" */
  label: string;
  /** which way the list opens */
  placement?: "bottom" | "top";
  /** show the language code instead of its name on narrower screens */
  compact?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const panel =
    placement === "bottom"
      ? "top-full right-0 pt-2 origin-top-right"
      : "bottom-full left-0 pb-2 origin-bottom-left lg:left-auto lg:right-0 lg:origin-bottom-right";

  return (
    <div ref={rootRef} className="relative inline-block">
      <button
        type="button"
        aria-label={`${label}: ${LANGUAGES[locale].label}`}
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className={`flex h-10 items-center gap-2 rounded-full border pl-3 pr-2.5 text-[14px] font-semibold text-white/90 transition-colors duration-300 hover:border-white/60 ${
          open ? "border-white/60" : "border-white/25"
        }`}
      >
        <Globe size={17} />
        {compact ? (
          <>
            <span className="uppercase lg:hidden">{locale}</span>
            <span className="hidden lg:inline">{LANGUAGES[locale].label}</span>
          </>
        ) : (
          LANGUAGES[locale].label
        )}
        <ChevronDown
          size={15}
          className={`transition-transform duration-300 ${open ? "rotate-180" : ""}`}
        />
      </button>

      <div
        className={`absolute z-50 w-48 transition-[opacity,transform,visibility] duration-200 ease-out ${panel} ${
          open ? "visible scale-100 opacity-100" : "invisible scale-95 opacity-0"
        }`}
      >
        <ul
          aria-label={label}
          className="rounded-2xl border border-white/10 bg-[#19191b] p-1.5 shadow-[0_24px_60px_-20px_rgb(0_0_0/0.9)]"
        >
          {LOCALES.map((option) => (
            <li key={option}>
              <LanguageLink
                locale={option}
                page={page}
                current={option === locale}
                flagSize={20}
                className="flex items-center gap-3 rounded-xl px-3 py-2 text-[14px] font-medium text-white/70 transition-colors duration-200 hover:bg-white/10 hover:text-white data-[current]:bg-white/[0.07] data-[current]:text-white"
              >
                {option === locale && <span className="ml-auto h-1.5 w-1.5 rounded-full bg-sun" />}
              </LanguageLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

/** The same choice laid out as chips, for the mobile menu. */
export function LanguageChips({
  locale,
  page = "home",
  label,
}: {
  locale: Locale;
  page?: PageKey;
  label: string;
}) {
  return (
    <ul aria-label={label} className="flex flex-wrap gap-2">
      {LOCALES.map((option) => (
        <li key={option}>
          <LanguageLink
            locale={option}
            page={page}
            current={option === locale}
            flagSize={20}
            className="flex items-center gap-2 rounded-full border border-white/15 py-1.5 pl-1.5 pr-3.5 text-[14px] font-semibold text-white/80 transition-colors duration-200 hover:border-white/40 data-[current]:border-sun data-[current]:bg-sun/15 data-[current]:text-white"
          />
        </li>
      ))}
    </ul>
  );
}
