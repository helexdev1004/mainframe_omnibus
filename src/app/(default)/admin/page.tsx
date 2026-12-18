import type { Metadata } from "next";
import AdminApp from "@/components/admin/AdminApp";

// The admin dashboard, for the mainframe team. English only, so it lives in
// the default language's tree alone.

export const metadata: Metadata = {
  title: "Admin — Main Frame Omnibus",
  robots: { index: false, follow: false },
};

export default function Page() {
  return <AdminApp />;
}
