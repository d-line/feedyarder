import { decodeHTMLStrict } from "entities";

// Decode one layer of complete entities in plain metadata only. Keep stored
// identities, URLs and the article body on their existing paths.
export function decodeDisplayText(value: string | null): string | null {
  return value?.includes("&") ? decodeHTMLStrict(value) : value;
}
