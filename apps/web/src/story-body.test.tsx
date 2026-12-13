// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { StoryBody } from "./story-body.js";

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });
const container = document.createElement("div");
const root = createRoot(container);
afterEach(async () => { await act(async () => root.render(null)); });

async function render(props: Parameters<typeof StoryBody>[0]) {
  await act(async () => root.render(<StoryBody {...props} />));
}

describe("StoryBody", () => {
  it("preserves plain text spacing, Unicode and literal markup with clickable URLs", async () => {
    const text = "  Первый 😀 中文\nNext\n\n\n  • bullet\n    indent <b>literal</b>\nhttps://example.com/a?a=1&b=2";
    await render({ contentHtml: text, contentType: "text", summaryText: null });
    expect(container.querySelector(".story-body-text")?.textContent).toBe(text);
    expect(container.querySelector("b")).toBeNull();
    expect(container.querySelector("a")?.href).toBe("https://example.com/a?a=1&b=2");
  });
  it("restores legacy plain content spacing and handles empty content", async () => {
    await render({ contentHtml: "one\n\n  two", summaryText: null });
    expect(container.querySelector(".story-body-text")?.textContent).toBe("one\n\n  two");
    await render({ contentHtml: null, summaryText: null });
    expect(container.textContent).toBe("No content.");
  });
  it("keeps semantic HTML and literal entity text without decoding it again", async () => {
    await render({ contentType: "html", summaryText: "summary", contentHtml: '<h2>Title</h2><p>First<br>next</p><p>&lt;b&gt;literal&lt;/b&gt;</p><ul><li>• list</li></ul><blockquote>quote</blockquote><pre>  code\nnext</pre>' });
    expect(container.querySelectorAll("p")).toHaveLength(2);
    expect(container.querySelector("br")).not.toBeNull();
    expect(container.querySelector("b")).toBeNull();
    expect(container.querySelector("pre")?.textContent).toBe("  code\nnext");
  });
  it("sanitizes malformed HTML while retaining readable content", async () => {
    await render({ contentType: "html", summaryText: null, contentHtml: '<p>Unclosed <strong>text<img src="data:image/png,x" onerror="bad()"><a href="file:///tmp/test">link' });
    expect(container.textContent).toContain("Unclosed text");
    expect(container.querySelector("[onerror], [src], [href]")).toBeNull();
  });

  it("renders every attachment kind, deduplicates embedded media and rejects unsafe URLs", async () => {
    const attachment = (url: string, kind: "image" | "video" | "audio" | "document" | "unknown") => ({ url, kind, mimeType: null, length: 42, title: null });
    await render({ contentType: "html", summaryText: null, baseUrl: "http://10.0.1.26/post/1", contentHtml: '<img src="/image.jpg"><video autoplay src="/inline.mp4"></video><audio autoplay><source src="/inline.mp3"></audio><img src="javascript:alert(1)" onerror="alert(1)"><script>bad()</script><a href="javascript:alert(1)">bad</a>', attachments: [
      attachment("http://10.0.1.26/image.jpg", "image"), attachment("http://10.0.1.26/inline.mp4", "video"), attachment("http://10.0.1.26/inline.mp3", "audio"),
      attachment("http://10.0.1.26/animated.gif", "image"), attachment("http://10.0.1.26/video.mp4", "video"), attachment("http://10.0.1.26/audio.mp3", "audio"),
      attachment("https://example.com/doc.pdf", "document"), attachment("https://example.com/file", "unknown"), attachment("javascript:alert(1)", "image")
    ] });
    expect(container.querySelectorAll(".story-attachment")).toHaveLength(5);
    expect(container.querySelectorAll("video")).toHaveLength(2);
    expect(container.querySelectorAll("audio")).toHaveLength(2);
    expect(container.querySelector("[autoplay], [onerror], script, [href^='javascript:'], [src^='javascript:']")).toBeNull();
    for (const player of Array.from(container.querySelectorAll("audio, video"))) {
      expect(player.hasAttribute("controls")).toBe(true);
      expect(player.getAttribute("preload")).toBe("none");
    }
    expect(container.querySelector("img")?.getAttribute("loading")).toBe("lazy");
  });
});
