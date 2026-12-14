"use client";

import { useCallback, useEffect, useState } from "react";
import type { Dictionary } from "@/i18n";
import { api, forgetAccount, rememberAccount, SESSION_ENDED } from "@/platform/client/api";
import { useRoute } from "@/platform/client/hooks";
import type { AdminDashboard, Me, SessionUser } from "@/platform/core/types";
import { BASE_PATH } from "@/platform/mode";
import { ArrowRight } from "../Icons";
import AppShell, { UserMenu } from "../platform/AppShell";
import DemoBar from "../platform/DemoBar";
import { LoadProblem, Loading, Note, useToast } from "../platform/ui";
import Bookings from "./Bookings";
import Clients from "./Clients";
import { errorMessage } from "./common";
import Dashboard from "./Dashboard";
import Emails from "./Emails";
import Meetings from "./Meetings";
import Requests from "./Requests";
import SettingsView from "./SettingsView";
import Waves from "./Waves";

/* ------------------------------------------------------------------ */
/* The admin dashboard, for the mainframe team: one page with tabs     */
/* (?tab=…). English only. Everything it shows is loaded for the admin */
/* who is logged in; anyone else is sent to log in.                    */
/* ------------------------------------------------------------------ */

const TABS = [
  { key: "dashboard", label: "Dashboard" },
  { key: "requests", label: "Requests" },
  { key: "meetings", label: "Meetings" },
  { key: "clients", label: "Clients" },
  { key: "waves", label: "Waves" },
  { key: "bookings", label: "Bookings" },
  { key: "emails", label: "Emails" },
  { key: "settings", label: "Settings" },
] as const;

type TabKey = (typeof TABS)[number]["key"];

const VIEWS = {
  dashboard: Dashboard,
  requests: Requests,
  meetings: Meetings,
  clients: Clients,
  waves: Waves,
  bookings: Bookings,
  emails: Emails,
  settings: SettingsView,
} satisfies Record<TabKey, unknown>;

const isTab = (value: string): value is TabKey => value in VIEWS;

export default function AdminApp({ demo, close }: { demo: Dictionary["demo"]; close: string }) {
  const route = useRoute();
  const { toast, show } = useToast();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [failure, setFailure] = useState<unknown>(null);
  const [attempt, setAttempt] = useState(0);
  const [counts, setCounts] = useState({ requests: 0, meetings: 0, unread: 0 });
  const login = `${BASE_PATH}/login/`;

  useEffect(() => {
    let current = true;
    const toLogin = () => window.location.replace(login);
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
  }, [login, attempt]);

  const refreshCounts = useCallback(async () => {
    try {
      const data = await api<AdminDashboard>("GET /admin/dashboard");
      setCounts({
        requests: data.stats.pendingRequests,
        meetings: data.stats.pendingMeetings,
        unread: data.unread,
      });
    } catch {
      // the numbers on the tabs are a convenience
    }
  }, []);

  const admin = user?.role === "admin";
  useEffect(() => {
    if (admin) void refreshCounts();
  }, [admin, refreshCounts]);

  const logout = async () => {
    try {
      await api("POST /auth/logout");
    } catch {
      // the session is forgotten here either way
    }
    forgetAccount();
    window.location.assign(`${BASE_PATH}/`);
  };

  const requested = route.get("tab");
  const tab: TabKey = isTab(requested) ? requested : "dashboard";

  let body: React.ReactNode;
  if (failure) {
    body = (
      <LoadProblem
        message={errorMessage(failure)}
        retry="Try again"
        onRetry={() => {
          setFailure(null);
          setAttempt((count) => count + 1);
        }}
      />
    );
  } else if (!user || !route.ready) {
    body = <Loading label="Loading…" />;
  } else if (!admin) {
    body = (
      <Note>
        <p>This page is for the mainframe team. Your bookings are in the client portal.</p>
        <a href={`${BASE_PATH}/portal/`} className="pf-link mt-2">
          Open the client portal
          <ArrowRight size={15} />
        </a>
      </Note>
    );
  } else {
    const View = VIEWS[tab];
    body = <View key={tab} route={route} toast={show} refreshCounts={refreshCounts} />;
  }

  return (
    <AppShell
      homeHref={`${BASE_PATH}/`}
      homeLabel="mainframe — home"
      badge="Admin"
      tabs={
        admin
          ? TABS.map((entry) => ({
              ...entry,
              href: route.href(entry.key === "dashboard" ? {} : { tab: entry.key }),
              count:
                entry.key === "requests"
                  ? counts.requests
                  : entry.key === "meetings"
                    ? counts.meetings
                    : entry.key === "dashboard"
                      ? counts.unread
                      : undefined,
            }))
          : null
      }
      current={tab}
      onSelect={(key) => route.go(key === "dashboard" ? {} : { tab: key })}
      navLabel="Admin sections"
      right={
        user && (
          <UserMenu
            name={`${user.firstName} ${user.lastName}`}
            lines={[user.email]}
            label="Account menu"
            items={[{ label: "Log out", onSelect: logout }]}
            compact
          />
        )
      }
      after={
        <>
          <DemoBar t={demo} closeLabel={close} />
          {toast}
        </>
      }
    >
      {body}
    </AppShell>
  );
}
