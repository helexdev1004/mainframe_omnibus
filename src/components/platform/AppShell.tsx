"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
// imported (not referenced by URL) so the path survives a basePath deploy
import logo from "../../../public/brand/hello-omnibus-logo-compact.svg";
import { ChevronDown } from "../Icons";
import { initials } from "./ui";

/* ------------------------------------------------------------------ */
/* The frame of the client portal and of the admin dashboard: a dark   */
/* bar with the logo, the sections (tabs) and the account menu, over a */
/* light page. Styles: .pf-* in src/app/platform.css.                  */
/* ------------------------------------------------------------------ */

export type ShellTab = { key: string; label: string; href: string; count?: number };

function Tabs({
  tabs,
  current,
  onSelect,
  label,
}: {
  tabs: ShellTab[];
  current: string;
  onSelect: (key: string) => void;
  label: string;
}) {
  return (
    <nav className="pf-tabs" aria-label={label}>
      {tabs.map((tab) => (
        <a
          key={tab.key}
          href={tab.href}
          className="pf-tab"
          aria-current={tab.key === current ? "page" : undefined}
          onClick={(event) => {
            if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
              return;
            }
            event.preventDefault();
            onSelect(tab.key);
          }}
        >
          {tab.label}
          {tab.count ? <span className="pf-tab-count">{tab.count}</span> : null}
        </a>
      ))}
    </nav>
  );
}

export default function AppShell({
  homeHref,
  homeLabel,
  badge,
  tabs,
  current = "",
  onSelect = () => undefined,
  navLabel = "",
  right,
  children,
  after,
}: {
  homeHref: string;
  /** accessible name of the logo's link */
  homeLabel: string;
  /** a small label beside the logo, e.g. "Admin" */
  badge?: string;
  tabs?: ShellTab[] | null;
  current?: string;
  onSelect?: (key: string) => void;
  /** accessible name of the tabs */
  navLabel?: string;
  /** the bar's right-hand end: language, account menu */
  right?: React.ReactNode;
  children: React.ReactNode;
  /** after the page: a passing confirmation */
  after?: React.ReactNode;
}) {
  const row = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const tab = row.current?.querySelector<HTMLElement>('[aria-current="page"]');
    if (tab && row.current) row.current.scrollLeft = tab.offsetLeft - 14;
  }, [current, tabs]);

  return (
    <div className="pf">
      <header className="pf-top">
        <div className="pf-top-in">
          <a href={homeHref} aria-label={homeLabel} className="shrink-0">
            <Image src={logo} alt="Hello! Omnibus" preload className="h-[22px] w-auto sm:h-[24px]" />
          </a>
          {badge && <span className="pf-top-label">{badge}</span>}
          {tabs && <Tabs tabs={tabs} current={current} onSelect={onSelect} label={navLabel} />}
          <div className="ml-auto flex items-center gap-3">{right}</div>
        </div>
        {/* on narrower screens the tabs get a row of their own */}
        {tabs && (
          <div ref={row} className="pf-tabs-row">
            <Tabs tabs={tabs} current={current} onSelect={onSelect} label={navLabel} />
          </div>
        )}
      </header>
      <main className="pf-main">{children}</main>
      {after}
    </div>
  );
}

/** The account button at the bar's end, and the menu it opens. */
export function UserMenu({
  name,
  lines,
  label,
  items,
  compact = false,
}: {
  name: string;
  /** show initials only in the bar (the name is in the menu), where the bar is full */
  compact?: boolean;
  /** shown under the name in the menu: email, company */
  lines: string[];
  /** accessible name of the button, e.g. "Account menu" */
  label: string;
  items: { label: string; onSelect: () => void }[];
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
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

  return (
    <div ref={root} className="pf-user">
      <button
        type="button"
        className="pf-user-button"
        aria-expanded={open}
        aria-label={`${label}: ${name}`}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="pf-initials">{initials(name)}</span>
        {!compact && <span className="pf-user-name">{name}</span>}
        <ChevronDown size={15} />
      </button>
      {open && (
        <div className="pf-menu">
          <p className="pf-menu-who">
            <strong>{name}</strong>
            {lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </p>
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              className="pf-menu-item"
              onClick={() => {
                setOpen(false);
                item.onSelect();
              }}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
