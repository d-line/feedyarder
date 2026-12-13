import { describe, expect, it } from "vitest";
import { mapAttachments } from "./attachments.js";

describe("mapAttachments", () => {
  it("maps multiple RSS, Atom and Media RSS attachments and merges duplicates", () => {
    const result = mapAttachments({
      enclosure: [
        { "@_url": "http://10.0.1.26/media/image.jpg", "@_type": "image/jpeg", "@_length": "123456" },
        { "@_url": "https://example.com/video.mp4", "@_type": "video/mp4" },
        { "@_url": "https://example.com/audio.mp3", "@_type": "audio/mpeg" }
      ],
      "atom:enclosure": [{ "@_href": "https://example.com/doc.pdf", "@_length": "42" }],
      "media:group": { "media:content": [{ "@_url": "http://10.0.1.26/media/image.jpg", "media:title": "Photo" }, { "@_url": "https://example.com/animated.gif" }] },
      "media:thumbnail": { "@_url": "https://example.com/thumb", "@_width": "128" }
    });
    expect(result).toHaveLength(6);
    expect(result.map((item) => item.kind)).toEqual(["image", "video", "audio", "document", "image", "image"]);
    expect(result[0]).toMatchObject({ title: "Photo", length: 123456, mimeType: "image/jpeg" });
  });
  it("rejects unsafe schemes and preserves unknown attachments without guessing from query parameters", () => {
    expect(mapAttachments({ enclosure: [
      { "@_url": "javascript:alert(1)" }, { "@_url": "data:image/png,x" },
      { "@_url": "file:///tmp/a.mp4" }, { "@_url": "invalid" },
      { "@_url": "https://example.com/blob?name=video.mp4", "@_length": "-1" }
    ] })).toEqual([{ url: "https://example.com/blob?name=video.mp4", kind: "unknown", mimeType: null, length: null, title: null }]);
  });
});
