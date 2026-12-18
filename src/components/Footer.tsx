import Image from "next/image";
import { pageHref, type Locale, type PageKey } from "@/i18n/config";
import type { Dictionary } from "@/i18n/dictionaries/en";
// imported (not referenced by URL) so the path survives a basePath deploy
import logo from "../../public/brand/hello-omnibus-logo.svg";
import LanguagePill from "./LanguageSwitcher";

export default function Footer({
  locale,
  page = "home",
  t,
  header,
}: {
  locale: Locale;
  /** which page this footer is on */
  page?: PageKey;
  t: Dictionary["footer"];
  /** the footer repeats the header's menu and language labels */
  header: Dictionary["header"];
}) {
  const home = page === "home" ? "" : pageHref(locale);
  const links = [
    { label: header.nav.waves, href: `${home}#waves` },
    { label: header.nav.how, href: `${home}#how-it-works` },
    { label: header.nav.markets, href: `${home}#markets` },
    { label: header.nav.about, href: `${home}#about` },
  ];
  // the account pages, in yellow under the sections
  const account = [
    { label: header.access, href: pageHref(locale, "register"), page: "register" },
    { label: header.login, href: pageHref(locale, "login"), page: "login" },
  ];

  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto max-w-[1320px] px-5 sm:px-8 lg:px-10">
        <div className="flex flex-col gap-8 py-10 lg:flex-row lg:items-center lg:gap-x-10 lg:py-9">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <a href={home || "#top"} aria-label={page === "home" ? t.top : header.home} className="shrink-0">
              <Image src={logo} alt="Hello! Omnibus – a product by Main Frame" className="h-[48px] w-auto" />
            </a>
            <span className="hidden h-9 w-px shrink-0 bg-white/15 sm:mx-2 sm:block" />
            <p className="max-w-[250px] text-[14px] font-medium leading-[1.45] text-white/75">
              {t.tagline}
            </p>
          </div>

          {/* two rows: the homepage's sections, then the account pages */}
          <nav className="flex flex-col gap-3 lg:ml-auto lg:items-end">
            <div className="flex flex-wrap gap-x-8 gap-y-3 lg:justify-end">
              {links.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className="whitespace-nowrap text-[14.5px] font-semibold text-white/85 transition-colors duration-300 hover:text-sun"
                >
                  {link.label}
                </a>
              ))}
            </div>
            <div className="flex flex-wrap gap-x-8 gap-y-3 lg:justify-end">
              {account.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={page === link.page ? "page" : undefined}
                  className="whitespace-nowrap text-[14.5px] font-semibold text-sun transition-colors duration-300 hover:text-white aria-[current]:text-white"
                >
                  {link.label}
                </a>
              ))}
            </div>
          </nav>

          <div className="shrink-0">
            <LanguagePill locale={locale} page={page} label={header.language} placement="top" />
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-white/[0.08] py-6 text-[13px] text-white/45 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 Main Frame. {t.rights}</p>
          <p className="flex gap-6">
            <a href="#" className="transition-colors hover:text-white/80">
              {t.privacy}
            </a>
            <a href="#" className="transition-colors hover:text-white/80">
              {t.terms}
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}
