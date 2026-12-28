// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";
import { RelativeTime } from "./relative-time.js";

it("shares one minute timer and releases it on unmount", () => {
  vi.useFakeTimers();
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  const container = document.createElement("div");
  const root = createRoot(container);
  const value = new Date(Date.now() - 60000).toISOString();
  try {
    act(() =>
      root.render(
        <>
          <RelativeTime value={value} />
          <RelativeTime value={value} />
        </>
      )
    );
    expect(vi.getTimerCount()).toBe(1);
    expect(container.textContent).toContain("1 minute ago");
    act(() => vi.advanceTimersByTime(60000));
    expect(container.textContent).toContain("2 minutes ago");
    act(() => root.unmount());
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
