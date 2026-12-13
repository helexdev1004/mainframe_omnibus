"use client";

import { useEffect, useState } from "react";
import type { Locale } from "@/i18n/config";
import {
  api,
  forgetAccount,
  problemText,
  rememberAccount,
  SESSION_ENDED,
} from "@/platform/client/api";
import { useRoute } from "@/platform/client/hooks";
import type { Me, SessionUser } from "@/platform/core/types";
import { BASE_PATH } from "@/platform/mode";
import { ArrowRight } from "../Icons";
import LanguagePill from "../LanguageSwitcher";
import AppShell, { UserMenu } from "../platform/AppShell";
import DemoBar from "../platform/DemoBar";
import { LoadProblem, Loading, Note, useToast } from "../platform/ui";
import Account from "./Account";
import type { PortalCopy } from "./copy";
import Overview from "./Overview";
import WaveList from "./WaveList";
import WaveView from "./WaveView";

/* ------------------------------------------------------------------ */
/* The client portal: one page, several views (?view=…).               */
/*                                                                     */
/* The page is static; who is looking is asked of the platform once it */
/* has loaded. A visitor who is not logged in is sent to log in – and  */
/* brought back to the wave they were looking at.                      */
/* ------------------------------------------------------------------ */

export default function PortalApp({
  locale,
  t,
  names,
  links,
}: {
  locale: Locale;
  t: PortalCopy;
  /** market names in this language, by market code */
  names: Record<string, string>;
  links: { home: string; login: string };
}) {
  const route = useRoute();
  const { toast, show } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    const toLogin = () => {
      const query = new URLSearchParams(window.location.search);
      const wave = query.get("view") === "wave" ? query.get("id") : null;
      window.location.replace(wave ? `${links.login}?next=${encodeURIComponent(`wave:${wave}`)}` : links.login);
    };
    api<Me>("GET /auth/me").then(
      (result) => {
        if (!current) return;
        if (!result.user) {
          forgetAccount();
          toLogin();
          return;
        }
        rememberAccount(result.user);
        setUser(result.user);
      },
      (error) => current && setFailure(error),
    );
    window.addEventListener(SESSION_ENDED, toLogin);
    return () => {
      current = false;
      window.removeEventListener(SESSION_ENDED, toLogin);
    };
  }, [links.login, attempt]);

  const logout = async () => {
    try {
      await api("POST /auth/logout");
    } catch {
      // the session is forgotten here either way
    }
    forgetAccount();
    window.location.assign(links.home);
  };

  const view = route.get("view");
  const client = user?.role === "client";

  let body: React.ReactNode;
  if (failure) {
    body = (
      <LoadProblem
        message={problemText(t.errors, failure)}
        retry={t.common.retry}
        onRetry={() => {
          setFailure(null);
          setAttempt((count) => count + 1);
        }}
      />
    );
  } else if (!user || !route.ready) {
    body = <Loading label={t.common.loading} />;
  } else if (!client) {
    body = (
      <Note>
        <p>{t.portal.adminNotice}</p>
        <a href={`${BASE_PATH}/admin/`} className="pf-link mt-2">
          {t.portal.adminLink}
          <ArrowRight size={15} />
        </a>
      </Note>
    );
  } else {
    const props = { locale, t, names, route, toast: show };
    body =
      view === "wave" ? (
        <WaveView key={route.get("id")} id={route.get("id")} {...props} />
      ) : view === "waves" ? (
        <WaveList {...props} />
      ) : view === "account" ? (
        <Account {...props} user={user} onUser={setUser} />
      ) : (
        <Overview {...props} />
      );
  }

  return (
    <AppShell
      homeHref={links.home}
      homeLabel={t.header.home}
      tabs={
        client
          ? [
              { key: "overview", label: t.portal.nav.overview, href: route.href({}) },
              { key: "waves", label: t.portal.nav.waves, href: route.href({ view: "waves" }) },
              { key: "account", label: t.portal.nav.account, href: route.href({ view: "account" }) },
            ]
          : null
      }
      current={view === "wave" ? "waves" : view || "overview"}
      onSelect={(key) => route.go(key === "overview" ? {} : { view: key })}
      navLabel={t.portal.menu}
      right={
        <>
          <LanguagePill locale={locale} page="portal" label={t.header.language} compact />
          {user && (
            <UserMenu
              name={`${user.firstName} ${user.lastName}`}
              lines={[user.email, user.group?.name ?? ""].filter(Boolean)}
              label={t.portal.menu}
              items={[
                ...(client ? [{ label: t.portal.nav.account, onSelect: () => route.go({ view: "account" }) }] : []),
                { label: t.account.logout, onSelect: logout },
              ]}
            />
          )}
        </>
      }
      after={
        <>
          <DemoBar t={t.demo} closeLabel={t.common.close} />
          {toast}
        </>
      }
    >
      {body}
    </AppShell>
  );
}
