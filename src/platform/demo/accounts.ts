// The sample accounts of the demonstration data (created in core/seed.ts).
// In a file of their own so the login page can list them without loading
// the rest of the platform.

export const DEMO_PASSWORD = "omnibus-demo";

export const DEMO_ACCOUNTS = [
  { email: "admin@mainframe.demo", name: "Alex Morgan", role: "admin", company: "" },
  { email: "anna.keller@northwind.demo", name: "Anna Keller", role: "client", company: "Northwind Foods" },
  { email: "marc.dubois@northwind.demo", name: "Marc Dubois", role: "client", company: "Northwind Foods" },
  { email: "sofia.rossi@helio.demo", name: "Sofia Rossi", role: "client", company: "Helio Mobility" },
] as const;
