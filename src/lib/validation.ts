// Input rules shared by the registration and login forms.
// They run in the browser; a backend must check again.

// letters from any alphabet, plus the punctuation real names contain
const NAME = /^[\p{L}\p{M}][\p{L}\p{M}'’. -]*$/u;

// something@domain.tld – deliberately loose; only a sent email proves an address
const EMAIL = /^[^\s@]+@([^\s@.]+\.)+[^\s@.]{2,}$/;

export const isName = (value: string) => NAME.test(value.trim());

export const isEmail = (value: string) => EMAIL.test(value.trim());

/** A tax ID as it would be stored: no spaces, dots, dashes or slashes; upper case. */
export const normaliseVat = (value: string) => value.replace(/[\s./-]/g, "").toUpperCase();

/**
 * VAT and tax IDs differ by country (DE123456789, NL123456789B01,
 * CHE-123.456.789, ten digits in Turkey, as few as two digits after "RO"…),
 * so this only rules out what cannot be one: it must be 4–16 letters and
 * digits once separators are removed, with at least two digits.
 */
export function isVat(value: string) {
  const id = normaliseVat(value);
  return /^[A-Z0-9]{4,16}$/.test(id) && (id.match(/\d/g)?.length ?? 0) >= 2;
}
