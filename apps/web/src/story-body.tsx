import type { Item } from "@feedyarder/contracts";
import { Fragment, memo, useMemo } from "react";

import { sanitizeFeedHtml } from "./sanitize-feed-html.js";
import { StoryMediaPlayer } from "./story-media-player.js";

interface StoryBodyProps {
  contentHtml: string | null;
  summaryText: string | null;
  contentType?: "text" | "html" | undefined;
  attachments?: Item["attachments"];
  media?: Item["media"];
  title?: string;
  baseUrl?: string | null;
}

export const StoryBody = memo(function StoryBody({
  contentHtml,
  summaryText,
  contentType,
  attachments = [],
  media,
  title = "media item",
  baseUrl
}: StoryBodyProps) {
  const value = contentHtml ?? summaryText ?? "No content.";
  // Old rows have no type marker. Recognize their markup while preserving plain text.
  const isHtml = contentType === "html" || (
    contentType === undefined && /(?:<|&lt;)\/?[a-z][a-z0-9:-]*(?:\s|>|&gt;|\/>)/iu.test(value)
  );
  const html = useMemo(
    () => isHtml ? sanitizeFeedHtml(value, contentType === undefined, baseUrl) : null,
    [isHtml, value, contentType, baseUrl]
  );
  const embeddedUrls = useMemo(() => embeddedMediaUrls(html), [html]);
  // Attachment deduplication mutates this working set.
  const embedded = new Set(embeddedUrls);
  const showPlayer = media?.kind && (!media.enclosureUrl || !embedded.has(media.enclosureUrl));

  if (showPlayer && media.enclosureUrl) embedded.add(media.enclosureUrl);
  if (showPlayer && media.imageUrl) embedded.add(media.imageUrl);

  const visible = attachments.filter((attachment) => {
    if (!safeUrl(attachment.url) || embedded.has(attachment.url)) return false;
    embedded.add(attachment.url);
    return true;
  });

  return (
    <>
      {showPlayer ? <StoryMediaPlayer media={media} title={title} /> : null}
      {html !== null ? (
        <div className="story-body story-body-html" dangerouslySetInnerHTML={{ __html: html }} />
      ) : (
        <div className="story-body story-body-text">{linkText(value)}</div>
      )}
      {visible.length ? (
        <section className="story-attachments" aria-label="attachments">
          {visible.map((attachment) => (
            <div className="story-attachment" key={attachment.url}>
              {attachment.kind === "image" ? (
                <img src={attachment.url} alt={attachment.title ?? ""} loading="lazy" />
              ) : null}
              {attachment.kind === "video" ? (
                <video controls preload="none" src={attachment.url} />
              ) : null}
              {attachment.kind === "audio" ? (
                <audio controls preload="none" src={attachment.url} />
              ) : null}
              <a href={attachment.url} target="_blank" rel="noreferrer">
                {attachment.title ?? `open ${attachment.kind === "unknown" ? "attachment" : attachment.kind}`}
              </a>
              {attachment.length !== null ? <span> ({attachment.length} bytes)</span> : null}
            </div>
          ))}
        </section>
      ) : null}
    </>
  );
});

function embeddedMediaUrls(html: string | null): Set<string> {
  const urls = new Set<string>();
  if (html === null) return urls;

  const template = document.createElement("template");
  template.innerHTML = html;
  const nodes = template.content.querySelectorAll(
    "img[src], video[src], audio[src], source[src], video[poster]"
  );
  for (const node of Array.from(nodes)) {
    for (const attribute of ["src", "poster"]) {
      const url = node.getAttribute(attribute);
      if (url) urls.add(url);
    }
  }
  return urls;
}

function safeUrl(value: string): boolean {
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function linkText(value: string) {
  return value.split(/(https?:\/\/[^\s<>"']+)/gu).map((part, index) => (
    /^https?:\/\//u.test(part) && safeUrl(part) ? (
      <a key={index} href={part} target="_blank" rel="noreferrer">{part}</a>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    )
  ));
}
