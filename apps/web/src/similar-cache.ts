import type { SimilarItemsResponse } from "@feedyarder/contracts";

// Each entry can retain five complete stories, including HTML and attachments.
const responses = new Map<string, SimilarItemsResponse>();
const capacity = 50;

export function cacheSimilar(id: string, result: SimilarItemsResponse) {
  if (result.status !== "ready") return;
  responses.delete(id);
  responses.set(id, result);
  if (responses.size > capacity) {
    const oldest = responses.keys().next().value;
    if (oldest !== undefined) responses.delete(oldest);
  }
}

export function getSimilar(id: string) {
  const result = responses.get(id);
  if (result) cacheSimilar(id, result);
  return result;
}

export function invalidateSimilarItem(id: string) {
  for (const [source, result] of responses) {
    if (result.items.some(item => item.id === id)) responses.delete(source);
  }
}
