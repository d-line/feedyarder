export interface ItemAttachment {
  url: string;
  mimeType: string | null;
  length: number | null;
  title: string | null;
  kind: "image" | "video" | "audio" | "document" | "unknown";
}

export function mapAttachments(raw: unknown): ItemAttachment[] {
  const extensions = object(raw);
  const attachments = new Map<string, ItemAttachment>();
  function add(input: unknown, thumbnail = false): void {
    for (const value of array(input)) {
      const node = object(value);
      const rawUrl = text(node["@_url"] ?? node.url ?? node["@_href"] ?? node.href);
      const url = safeMediaUrl(rawUrl?.replace(/&amp;/gu, "&") ?? null);
      if (!url) continue;
      const mimeType = text(node["@_type"] ?? node.type)?.toLowerCase() ?? null;
      const size = text(node["@_length"] ?? node.length ?? node["@_fileSize"] ?? node.fileSize);
      const length = size !== null && /^\d+$/.test(size) && Number.isSafeInteger(Number(size)) ? Number(size) : null;
      const medium = text(node["@_medium"] ?? node.medium);
      const kind = attachmentKind(url, mimeType, thumbnail ? "image" : medium);
      const previous = attachments.get(url);
      attachments.set(url, {
        url,
        mimeType: previous?.mimeType ?? mimeType,
        length: previous?.length ?? length,
        title: previous?.title ?? text(node["media:title"] ?? node["@_title"] ?? node.title),
        kind: previous && previous.kind !== "unknown" ? previous.kind : kind
      });
    }
  }
  add(extensions.enclosure);
  add(extensions["atom:enclosure"]);
  const groups = [extensions, ...array(extensions["media:group"]).map(object)];
  for (const group of groups) {
    add(group["media:content"]);
    add(group["media:thumbnail"], true);
  }
  return [...attachments.values()];
}

export function safeMediaUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function attachmentKind(url: string, mime: string | null, medium: string | null): ItemAttachment["kind"] {
  for (const kind of ["image", "video", "audio"] as const) {
    if (mime?.startsWith(`${kind}/`) || (!mime && medium === kind)) return kind;
  }
  if (mime && mime !== "application/octet-stream") return "document";
  const extension = new URL(url).pathname.split(".").pop()?.toLowerCase();
  if (["jpg", "jpeg", "png", "gif", "webp", "avif"].includes(extension ?? "")) return "image";
  if (["mp4", "webm", "mov", "m4v", "ogv"].includes(extension ?? "")) return "video";
  if (["mp3", "m4a", "ogg", "wav", "flac", "opus"].includes(extension ?? "")) return "audio";
  if (["pdf", "doc", "docx", "txt", "zip"].includes(extension ?? "")) return "document";
  return "unknown";
}

function object(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}
function array(value: unknown): unknown[] {
  return value == null ? [] : Array.isArray(value) ? value : [value];
}
function text(value: unknown): string | null {
  if (typeof value === "string" || typeof value === "number") return String(value).trim() || null;
  return typeof value === "object" && value ? text(object(value)["#text"] ?? object(value).__cdata) : null;
}
