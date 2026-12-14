// The people of the sample data (created in core/seed.ts). They are
// invented, and so are their addresses: the platform never emails them,
// even on a server that sends email (see core/mail.ts).

export const DEMO_PASSWORD = "omnibus-platform";

export const SAMPLE_PEOPLE = {
  alex: "alex.morgan@mainframe.eu",
  anna: "anna.keller@northwind-foods.de",
  marc: "marc.dubois@northwind-foods.de",
  tom: "tom.becker@northwind-foods.de",
  sofia: "sofia.rossi@heliomobility.it",
  luca: "luca.bianchi@heliomobility.it",
  elif: "elif.yilmaz@bosphorusretail.com.tr",
  lena: "lena.novak@adriatic-beverages.si",
} as const;

const sample = new Set<string>(Object.values(SAMPLE_PEOPLE));

/** Whether an address belongs to someone in the sample data. */
export const isSampleAddress = (email: string) => sample.has(email.trim().toLowerCase());
