"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { pageHref, type Locale, type PageKey } from "@/i18n/config";
import type { Dictionary } from "@/i18n";
import { readAccount, type AccountNote } from "@/platform/client/api";
import { BASE_PATH } from "@/platform/mode";
// imported (not referenced by URL) so the path survives a basePath deploy
import logo from "../../public/brand/hello-omnibus-logo.svg";
import logoCompact from "../../public/brand/hello-omnibus-logo-compact.svg";
import { Close, Menu } from "./Icons";
import LanguagePill, { LanguageChips } from "./LanguageSwitcher";

/**
 * Three arrangements, chosen so that the longest translation still fits:
 * · 1280px and up – the full menu in the bar
 * · below that     – a menu button; the bar keeps language, log in and the CTA
 * · small phones   – logo and menu button only; everything else is in the menu
 *
 * "Log in" and "Request access" sit together, the way "Log in" and "Sign up"
 * do elsewhere: for a new client, requesting access is the first step, and
 * the bar's yellow button. Once someone is logged in it becomes "Book a
 * meeting", which otherwise lives in the menu (and on the homepage).
 */
export default function Header({
  locale,
  page = "home",
  t,
  account,
}: {
  locale: Locale;
  /** which page this header is on */
  page?: PageKey;
  t: Dictionary["header"];
  /** what "Log in" becomes for someone who is logged in */
  account: Dictionary["account"];
}) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  // read after the page has loaded: the static HTML always says "Log in"
  const [note, setNote] = useState<AccountNote | null>(null);
  useEffect(() => setNote(readAccount()), []);
  const entry = !note
    ? { label: t.login, href: pageHref(locale, "login") }
    : note.role === "admin"
      ? { label: account.admin, href: `${BASE_PATH}/admin/` }
      : { label: account.portal, href: pageHref(locale, "portal") };
  const meeting = { label: t.cta, href: pageHref(locale, "meeting"), page: "meeting" };
  const access = { label: t.access, href: pageHref(locale, "register"), page: "register" };
  const primary = note ? meeting : access;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // On the homepage the menu scrolls within the page; from any other page it
  // leads back to the homepage's sections.
  const home = page === "home" ? "" : pageHref(locale);
  const nav = [
    { label: t.nav.waves, href: `${home}#waves` },
    { label: t.nav.how, href: `${home}#how-it-works` },
    { label: t.nav.markets, href: `${home}#markets` },
    { label: t.nav.about, href: `${home}#about` },
  ];

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-500 ${
        open
          ? "border-b border-white/[0.07] bg-ink"
          : scrolled
            ? "header-solid border-b border-white/[0.07]"
            : "border-b border-transparent"
      }`}
    >
      <div
        className={`mx-auto flex max-w-[1320px] items-center px-5 transition-[height] duration-500 sm:px-8 lg:px-10 ${
          scrolled ? "h-[68px]" : "h-[84px]"
        }`}
      >
        {/* phones: "Hello! Omnibus" alone; from 640px the full logo, whose
            "a product by mainframe" line is too small to read below 40px */}
        <a href={home || "#top"} aria-label={t.home} className="shrink-0">
          <Image src={logoCompact} alt="Hello! Omnibus" preload className="h-[22px] w-auto sm:hidden" />
          <Image
            src={logo}
            alt="Hello! Omnibus – a product by Main Frame"
            preload
            className="hidden h-[40px] w-auto sm:block lg:h-[44px]"
          />
        </a>

        <span className="mx-7 hidden h-7 w-px bg-white/15 xl:block" />

        <nav className="hidden items-center gap-9 whitespace-nowrap xl:flex">
          {nav.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="group relative py-2 text-[15px] font-semibold text-white/85 transition-colors duration-300 hover:text-white"
            >
              {item.label}
              <span className="absolute inset-x-0 -bottom-0.5 h-[2px] origin-left scale-x-0 rounded-full bg-sun transition-transform duration-500 ease-out group-hover:scale-x-100" />
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3 whitespace-nowrap sm:gap-5">
          <div className="hidden sm:block">
            <LanguagePill locale={locale} page={page} label={t.language} compact />
          </div>
          <a
            href={entry.href}
            aria-current={page === "login" ? "page" : undefined}
            className="hidden text-[15px] font-semibold text-white/90 transition-colors duration-300 hover:text-sun aria-[current]:text-sun md:block"
          >
            {entry.label}
          </a>
          <a
            href={primary.href}
            aria-current={page === primary.page ? "page" : undefined}
            className="btn btn-sun h-9 px-4 text-[13.5px] max-[439px]:hidden sm:h-10 sm:px-5 sm:text-[14.5px]"
          >
            {primary.label}
          </a>
          <button
            type="button"
            aria-label={open ? t.closeMenu : t.openMenu}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
            className="-mr-1 flex h-10 w-10 items-center justify-center rounded-full text-white xl:hidden"
          >
            {open ? <Close size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Menu sheet (below 1280px) */}
      <div
        inert={!open}
        className={`grid overflow-hidden transition-[grid-template-rows,opacity] duration-500 ease-out xl:hidden ${
          open ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="min-h-0">
          <div className="max-h-[calc(100svh-68px)] overflow-y-auto px-5 pb-7 pt-1 sm:px-8 lg:px-10">
            <nav className="mx-auto flex max-w-[1240px] flex-col">
              {nav.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="display border-b border-white/[0.08] py-3.5 text-[26px] text-white"
                >
                  {item.label}
                </a>
              ))}
            </nav>

            <div className="mx-auto mt-6 flex max-w-[1240px] flex-col gap-6">
              {/* what the bar has no room for: its yellow button on small
                  phones, the other of the two buttons, and log in */}
              <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
                <a
                  href={primary.href}
                  aria-current={page === primary.page ? "page" : undefined}
                  className="btn btn-sun h-11 px-6 text-[15px] min-[440px]:hidden"
                >
                  {primary.label}
                </a>
                {!note && (
                  <a
                    href={meeting.href}
                    aria-current={page === "meeting" ? "page" : undefined}
                    className="btn btn-ghost h-11 px-6 text-[15px]"
                  >
                    {meeting.label}
                  </a>
                )}
                <a
                  href={entry.href}
                  aria-current={page === "login" ? "page" : undefined}
                  className="text-[15px] font-semibold text-white/85 aria-[current]:text-sun md:hidden"
                >
                  {entry.label}
                </a>
              </div>

              <div>
                <p className="mb-3 text-[11.5px] font-extrabold uppercase tracking-[0.16em] text-white/45">
                  {t.language}
                </p>
                <LanguageChips locale={locale} page={page} label={t.language} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
