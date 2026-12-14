import type { Dictionary } from "@/i18n";
import type { Route } from "@/platform/client/hooks";

/** The part of a language's copy the client portal uses. */
export type PortalCopy = Pick<
  Dictionary,
  | "portal"
  | "timings"
  | "phases"
  | "price"
  | "waves"
  | "schedule"
  | "errors"
  | "common"
  | "account"
  | "demo"
  | "header"
  | "calendar"
>;

/** What every view of the portal is given. */
export type ViewProps = {
  locale: string;
  t: PortalCopy;
  /** market names in this language, by market code */
  names: Record<string, string>;
  route: Route;
  /** shows a passing confirmation */
  toast: (message: string) => void;
};
