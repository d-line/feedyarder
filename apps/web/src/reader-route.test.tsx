// @vitest-environment jsdom
import { act } from "react";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import { ReaderRoute } from "./reader-route.js";

const api = vi.hoisted(() => ({
  listFeeds: vi.fn().mockResolvedValue([]),
  listFolders: vi.fn().mockResolvedValue([]),
  listItems: vi.fn(),
  updateItemState: vi.fn(),
  getApiErrorMessage: String,
}));
vi.mock("./api-client.js", () => api);

it("ignores late pagination after search and cancels pending work on unmount", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("scrollTo", vi.fn());
  const container = document.createElement("div");
  const root = createRoot(container);
  const page = (title: string) => ({
    items: Array.from({ length: 100 }, (_, i) => ({ id: title + i, title })),
    nextCursor: "more",
  });
  let finish!: (result: ReturnType<typeof page>) => void;
  const delayed = new Promise<ReturnType<typeof page>>((resolve) => {
    finish = resolve;
  });
  api.listItems
    .mockResolvedValueOnce(page("first"))
    .mockReturnValueOnce(delayed)
    .mockResolvedValueOnce(page("current"))
    .mockReturnValueOnce(new Promise(() => {}));
  try {
    await act(async () =>
      root.render(
        <MemoryRouter>
          <ReaderRoute />
        </MemoryRouter>
      )
    );
    const more = () =>
      container
        .querySelector<HTMLButtonElement>(".load-more-row button")!
        .click();
    await act(async () => {
      more();
      more();
    });
    expect(api.listItems).toHaveBeenCalledTimes(2);
    expect(api.listItems.mock.calls[1]?.[0].cursor).toBe("more");
    container.querySelector<HTMLInputElement>('input[type="search"]')!.value =
      "  current ";
    await act(async () => {
      container
        .querySelector("form")!
        .dispatchEvent(
          new Event("submit", { bubbles: true, cancelable: true })
        );
    });
    expect(api.listItems.mock.calls[1]?.[0].signal.aborted).toBe(true);
    expect(api.listItems.mock.calls[2]?.[0]).toMatchObject({
      q: "current",
      cursor: null,
    });
    await act(async () => finish(page("obsolete")));
    expect(container.querySelector(".story-list")?.textContent).toContain(
      "current"
    );
    expect(container.textContent).not.toContain("obsolete");
    expect(api.listFeeds).toHaveBeenCalledTimes(1);
    expect(api.listFolders).toHaveBeenCalledTimes(1);
    await act(async () => more());
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
  expect(api.listItems.mock.calls[3]?.[0].signal.aborted).toBe(true);
});

it("applies rapid toggles immediately and rolls back only the failed write", async () => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  vi.stubGlobal("scrollTo", vi.fn());
  const container = document.createElement("div");
  const root = createRoot(container);
  const item = { id: "test", title: "test", isRead: false, isStarred: false };
  api.listItems.mockResolvedValueOnce({ items: [item], nextCursor: null });
  let finish!: () => void;
  api.updateItemState
    .mockReturnValueOnce(
      new Promise((resolve) => {
        finish = () => resolve({ ...item, isRead: true });
      })
    )
    .mockRejectedValueOnce(new Error("offline"));
  const press = (key: string) =>
    act(() => {
      window.dispatchEvent(new KeyboardEvent("keydown", { key }));
    });
  try {
    await act(async () =>
      root.render(
        <MemoryRouter>
          <ReaderRoute />
        </MemoryRouter>
      )
    );
    press("m");
    expect(container.querySelector(".story-row-read")).toBeTruthy();
    press("m");
    press("s");
    expect(container.querySelector(".story-row-read")).toBeNull();
    expect(container.querySelector(".story-row .story-star")).toBeTruthy();
    expect(api.updateItemState).toHaveBeenCalledTimes(1);
    await act(async () => finish());
    expect(api.updateItemState).toHaveBeenLastCalledWith("test", {
      isRead: false,
      isStarred: true,
    });
    expect(container.querySelector(".story-row-read")).toBeTruthy();
    expect(container.querySelector(".story-row .story-star")).toBeNull();
    expect(container.querySelector('[role="alert"]')?.textContent).toContain(
      "offline"
    );
  } finally {
    act(() => root.unmount());
    vi.unstubAllGlobals();
  }
});
