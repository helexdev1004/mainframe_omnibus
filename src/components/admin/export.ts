import { marketName } from "@/platform/core/markets";
import type { ExportRow } from "@/platform/core/types";

// The questions spreadsheet: one row per question, ready to hand to the
// fieldwork team (and to check invoices against).

export const QUESTION_HEADER = [
  "Market",
  "Wave type",
  "Questions due",
  "Fieldwork start",
  "Fieldwork end",
  "Data delivery",
  "Client group",
  "Client reference",
  "Question no.",
  "Question",
  "Answer options",
  "Question type / instructions",
  "Added by",
  "Added on",
  "Price (EUR, excl. VAT)",
];

export const questionRow = (row: ExportRow): (string | number)[] => [
  marketName(row.market),
  row.type === "free" ? "Free" : "Standard",
  row.questionsDue,
  row.fieldworkStart,
  row.fieldworkEnd,
  row.deliveryDate,
  row.group,
  row.reference,
  row.position,
  row.text,
  row.answers,
  row.instructions,
  row.addedBy,
  row.addedAt.slice(0, 10),
  (row.priceCents / 100).toFixed(2),
];
