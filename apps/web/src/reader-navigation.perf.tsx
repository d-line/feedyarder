import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { ReaderRoute } from "./reader-route.js";

const data = vi.hoisted(() => ({
  feeds: [] as { id: string; title: string }[],
  items: [] as { id: string; publishedAt: string }[],
}));

vi.mock("./api-client.js", () => ({
  listFeeds: async () => data.feeds,
  listFolders: async () => [],
  listItems: async () => ({ items: data.items, nextCursor: null }),
}));

// Measures React update cost only. No network, scrolling, layout or painting.
it.each([
  [100, 100],
  [1000, 100],
  [100, 10000],
  [1000, 10000],
])("j navigation with %i stories and %i feeds", async (stories, feeds) => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal("requestAnimationFrame", () => 0);
  data.items = Array.from({ length: stories }, (_, i) => ({
    id: String(i),
    publishedAt: new Date(Date.now() - i * 60000).toISOString(),
  }));
  data.feeds = Array.from({ length: feeds }, (_, i) => ({
    id: String(i),
    title: "feed" + i,
  }));
  const container = document.createElement("div");
  const root = createRoot(container);
  try {
    await act(async () =>
      root.render(
        <MemoryRouter>
          <ReaderRoute />
        </MemoryRouter>
      )
    );
    const times: number[] = [];
    for (let i = 0; i < 13; i++) {
      const start = performance.now();
      act(() => {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "j" }));
      });
      if (i >= 2) times.push(performance.now() - start);
    }
    expect(
      container
        .querySelectorAll(".story-row")[13]
        ?.classList.contains("story-row-active")
    ).toBe(true);
    console.log(
      "Median update (ms)",
      times.sort((a, b) => a - b)[5]?.toFixed(2)
    );
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
