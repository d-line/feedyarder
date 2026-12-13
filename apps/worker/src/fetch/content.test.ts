import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseFeedDocument } from "./normalize.js";
import { prepareSimilarityText } from "../similarity/text.js";

const rss = readFileSync(new URL("./fixtures/content.rss.xml", import.meta.url), "utf8");
const atom = readFileSync(new URL("./fixtures/content.atom.xml", import.meta.url), "utf8");

describe("content representations", () => {
  it("preserves text whitespace, Unicode, links and every RSS attachment", () => {
    const item = parseFeedDocument(rss, "feed").items[0]!;
    expect(item.contentHtml).toBe("  Первый абзац сообщения.\nSingle line 😀 中文\n\n\n  • Второй абзац\n    indented\nhttps://example.com/article?a=1&b=2\n");
    expect(item.rawExtensionData["fy:contentType"]).toBe("text");
    expect(item.rawExtensionData.enclosure).toHaveLength(3);
    expect(item.rawExtensionData["media:group"]).toBeDefined();
  });
  it("selects full HTML and retains its summary and HTML entities", () => {
    const item = parseFeedDocument(rss, "feed").items[1]!;
    expect(item.summaryText).toBe("Summary");
    expect(item.contentHtml).toContain("<p>One &amp; two<br>next</p>");
    expect(item.rawExtensionData["fy:contentType"]).toBe("html");
    expect(parseFeedDocument(rss, "feed").items[2]?.contentHtml).toBe("<p>HTML &amp; entities</p>");
    expect(parseFeedDocument(rss, "feed").items[3]?.contentHtml).toBeNull();
  });
  it("respects Atom text, HTML and XHTML and retains enclosure links", () => {
    const items = parseFeedDocument(atom, "feed").items;
    expect(items[0]?.contentHtml).toBe("  literal <b>text</b>\n\n  • 😀 Привет");
    expect(items[0]?.rawExtensionData["fy:contentType"]).toBe("text");
    expect(items[0]?.rawExtensionData["atom:enclosure"]).toEqual([expect.objectContaining({ "@_href": "http://10.0.1.26/media/movie.mp4?a=1&amp;b=2" })]);
    expect(items[1]?.contentHtml).toBe("<p>Full &amp; safe<br/>body</p>");
    expect(items[2]?.contentHtml).toContain("<p>First <em>emphasis</em> tail</p>");
    expect(items[2]?.contentHtml).toContain("tail");
    expect(items[3]?.contentHtml).toBe("Fallback");
  });
  it("keeps identity and normalized similarity text independent of display whitespace", () => {
    const item = parseFeedDocument(rss, "feed").items[0]!;
    const collapsed = { ...item, contentHtml: item.contentHtml!.replace(/\s+/gu, " "), summaryText: item.summaryText!.replace(/\s+/gu, " ") };
    expect(prepareSimilarityText(item)).toEqual(prepareSimilarityText(collapsed));
    expect(parseFeedDocument(rss.replace('Single line', 'Updated line'), "feed").items[0]?.dedupeKey).toBe(item.dedupeKey);
  });
  it("rejects empty and unsupported feeds", () => {
    expect(() => parseFeedDocument("", "feed")).toThrow();
    expect(() => parseFeedDocument("<html>bad</html>", "feed")).toThrow();
  });
});
