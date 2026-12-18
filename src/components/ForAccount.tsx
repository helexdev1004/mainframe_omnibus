"use client";

import { useAccountNote } from "@/platform/client/account";

/**
 * Shows `guest` to a visitor, and `client` (or `admin`) to someone who is
 * logged in: "Request access" becomes "Book a wave" once one has an account.
 * The page is static, so the guest version is what loads first; the swap
 * happens as soon as the page knows (see platform/client/account.ts).
 */
export default function ForAccount({
  guest,
  client,
  admin,
}: {
  guest: React.ReactNode;
  client: React.ReactNode;
  /** for an admin; the client version if left out */
  admin?: React.ReactNode;
}) {
  const note = useAccountNote();
  if (!note) return <>{guest}</>;
  return <>{note.role === "admin" && admin !== undefined ? admin : client}</>;
}
