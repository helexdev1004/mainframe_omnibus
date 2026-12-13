/**
 * Replaces {name} placeholders in a dictionary string.
 *
 * In a file of its own so that pages running in the browser can use it
 * without pulling in every language's dictionary.
 */
export const fill = (template: string, values: Record<string, string>) =>
  template.replace(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);
