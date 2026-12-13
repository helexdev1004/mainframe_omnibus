import type { Metadata } from "next";
import AdminApp from "@/components/admin/AdminApp";
import { getDictionary } from "@/i18n";

// The admin dashboard, for the mainframe team. English only, so it lives in
// the default language's tree alone.

export const metadata: Metadata = {
  title: "Admin — mainframe omnibus",
  robots: { index: false, follow: false },
};

export default function Page() {
  const en = getDictionary("en");
  return <AdminApp demo={en.demo} close={en.common.close} />;
}
