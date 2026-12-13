import DOMPurify from "dompurify";

export function sanitizeFeedHtml(html: string, decodeLegacy = true, baseUrl?: string | null): string {
  const sanitized = DOMPurify.sanitize(decodeLegacy ? decodeEntityEncodedHtml(html) : html, {
    FORBID_ATTR: ["onerror", "onload", "style", "autoplay", "srcset"],
    FORBID_TAGS: [
      "base",
      "embed",
      "form",
      "iframe",
      "input",
      "link",
      "meta",
      "object",
      "script",
      "style"
    ],
    USE_PROFILES: {
      html: true
    }
  });
  const template = document.createElement("template");
  template.innerHTML = sanitized;
  for (const element of Array.from(template.content.querySelectorAll("[src], [poster], [href]"))) {
    for (const attribute of ["src", "poster", "href"]) {
      const value = element.getAttribute(attribute);
      if (value === null) continue;
      try {
        const url = new URL(value, baseUrl ?? document.baseURI);
        const allowed = attribute === "href" ? ["http:", "https:", "mailto:", "tel:"] : ["http:", "https:"];
        if (allowed.includes(url.protocol)) element.setAttribute(attribute, url.href);
        else element.removeAttribute(attribute);
      } catch {
        element.removeAttribute(attribute);
      }
    }
  }
  for (const image of Array.from(template.content.querySelectorAll("img"))) image.setAttribute("loading", "lazy");
  for (const media of Array.from(template.content.querySelectorAll("audio, video"))) {
    media.setAttribute("controls", "");
    media.setAttribute("preload", "none");
  }
  return template.innerHTML;
}

function decodeEntityEncodedHtml(html: string): string {
  let decoded = html;

  for (let attempt = 0; attempt < 2 && containsEntityEncodedTag(decoded); attempt += 1) {
    const textarea = document.createElement("textarea");
    textarea.innerHTML = decoded;
    const nextDecoded = textarea.value;

    if (nextDecoded === decoded) {
      break;
    }

    decoded = nextDecoded;
  }

  return decoded;
}

function containsEntityEncodedTag(html: string): boolean {
  return /&lt;\/?[a-z][a-z0-9:-]*(?:\s|\/?&gt;|[/>])/iu.test(html);
}
