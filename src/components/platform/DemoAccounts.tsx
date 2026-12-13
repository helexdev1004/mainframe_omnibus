"use client";

import type { Dictionary } from "@/i18n";
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from "@/platform/demo/accounts";
import { IS_DEMO } from "@/platform/mode";
import { FILL_EVENT, type FillDetail } from "../LoginForm";
import { initials } from "./ui";

/**
 * On the demo site's login page: the sample accounts, one click each to
 * fill in the form. On a server build it renders nothing.
 */
export default function DemoAccounts({ t }: { t: Dictionary["demo"] }) {
  if (!IS_DEMO) return null;

  const use = (email: string) => {
    const detail: FillDetail = { email, password: DEMO_PASSWORD };
    window.dispatchEvent(new CustomEvent(FILL_EVENT, { detail }));
  };

  // the password is set apart, wherever the sentence puts it
  const [before, after = ""] = t.accountsHint.split("{password}");

  return (
    <div className="mt-9 max-w-[460px]">
      <h2 className="auth-aside-title">{t.accounts}</h2>
      <p className="mt-4 text-[14.5px] leading-[1.5] text-white/65">
        {before}
        <code className="rounded-md bg-white/10 px-1.5 py-0.5 font-semibold text-sun">
          {DEMO_PASSWORD}
        </code>
        {after}
      </p>
      <div className="pf-accounts">
        {DEMO_ACCOUNTS.map((account) => (
          <button
            key={account.email}
            type="button"
            className="pf-account"
            onClick={() => use(account.email)}
          >
            <span className="pf-initials">{initials(account.name)}</span>
            <span className="min-w-0">
              <strong>{account.name}</strong>
              {account.role === "admin" ? t.roleAdmin : `${t.roleClient} · ${account.company}`}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
