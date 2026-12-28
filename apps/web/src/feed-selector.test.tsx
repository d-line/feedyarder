// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import type { Feed } from "@feedyarder/contracts";
import { FeedSelector } from "./feed-selector.js";

it("bounds options and selects a distant feed by URL with the keyboard", () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  const select = vi.fn();
  const feeds = Array.from(
    { length: 10000 },
    (_, i) =>
      ({
        id: String(i),
        title: "Feed " + i,
        feedUrl: "https://example.com/" + i,
      } as Feed)
  );
  try {
    act(() =>
      root.render(
        <FeedSelector feeds={feeds} feedId="1" updateScopeFilter={select} />
      )
    );
    const input = container.querySelector("input")!;
    act(() => input.focus());
    expect(container.querySelectorAll('[role="option"]')).toHaveLength(30);
    act(() => {
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
      )!.set!.call(input, "com/999");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    const press = (key: string) =>
      act(() => {
        input.dispatchEvent(
          new KeyboardEvent("keydown", { key, bubbles: true })
        );
      });
    press("ArrowDown");
    press("Enter");
    expect(select).toHaveBeenCalledWith("feedId", "9990");
    expect(input.getAttribute("aria-expanded")).toBe("false");
  } finally {
    act(() => root.unmount());
    container.remove();
    vi.unstubAllGlobals();
  }
});
