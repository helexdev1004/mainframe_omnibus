// What a wave costs. Money is whole euro cents.
//
// The rule, per market and per client group:
//   · the first questions (3 by default) cost one base price together
//     (470.00 € by default);
//   · each question after those costs the extra price (95.00 € by default).
//
// The price belongs to the GROUP's booking, not to the person: when a
// colleague adds questions to a wave their team has already booked, the base
// price is not charged again – their questions continue the team's count.
//
// A free wave has a base price and an extra price of 0, and a limit on the
// number of questions a team may send.

export type PriceTerms = {
  basePriceCents: number;
  includedQuestions: number;
  extraPriceCents: number;
  /** the most questions one team may send; null for no limit */
  maxQuestions: number | null;
};

export const DEFAULT_TERMS = {
  standard: { basePriceCents: 47_000, includedQuestions: 3, extraPriceCents: 9_500, maxQuestions: null },
  free: { basePriceCents: 0, includedQuestions: 3, extraPriceCents: 0, maxQuestions: 3 },
} satisfies Record<string, PriceTerms>;

type Charged = Pick<PriceTerms, "basePriceCents" | "includedQuestions" | "extraPriceCents">;

/** A team's total for `count` questions in one wave. */
export function totalFor(terms: Charged, count: number) {
  if (count <= 0) return 0;
  return terms.basePriceCents + Math.max(0, count - terms.includedQuestions) * terms.extraPriceCents;
}

/** What the question at `position` (1 = the team's first) adds to the total. */
export const priceOfQuestion = (terms: Charged, position: number) =>
  totalFor(terms, position) - totalFor(terms, position - 1);

/** How the total is made up, for a price summary. */
export function breakdown(terms: Charged, count: number) {
  const extra = Math.max(0, count - terms.includedQuestions);
  return {
    baseCents: count > 0 ? terms.basePriceCents : 0,
    extraCount: extra,
    extraCents: extra * terms.extraPriceCents,
    totalCents: totalFor(terms, count),
  };
}
