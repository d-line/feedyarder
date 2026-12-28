import { useStoryWindow } from "./use-story-window.js";
import { ReaderToolbar, type ReaderFilters } from "./reader-toolbar.js";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { type Feed, type Folder, type Item } from "@feedyarder/contracts";

import {
  getApiErrorMessage,
  listFeeds,
  listFolders,
  listItems,
  updateItemState,
} from "./api-client.js";
import { StoryRow } from "./story-row.js";

export function ReaderRoute() {
  const [searchParams, setSearchParams] = useSearchParams();
  const feedId = searchParams.get("feedId") ?? "";
  const folderId = searchParams.get("folderId") ?? "";
  const [folders, setFolders] = useState<Folder[]>([]);
  const [feeds, setFeeds] = useState<Feed[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [activeItemId, setActiveItemId] = useState("");
  const [expandedItemId, setExpandedItemId] = useState<string | null>(null);
  const [filters, setFilters] = useState<ReaderFilters>({
    q: "",
    readMode: "unread",
    starredOnly: false,
  });
  const itemRefs = useRef<Record<string, HTMLElement | null>>({});
  const { listRef, margin, rows, virtualizer } = useStoryWindow(items);
  const lastVisible = virtualizer.range?.endIndex ?? -1;
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const [directoryError, setDirectoryError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([listFolders(signal), listFeeds({ signal })])
      .then(([folders, feeds]) => {
        if (signal.aborted) return;
        setFolders(folders);
        setFeeds(feeds);
      })
      .catch((error) => {
        if (!signal.aborted) setDirectoryError(getApiErrorMessage(error));
      });
    return () => controller.abort();
  }, []);

  const pendingPage = useRef<AbortController | null>(null);
  const loadPage = useCallback(
    async (cursor: string | null) => {
      if (pendingPage.current) return;
      const controller = new AbortController();
      pendingPage.current = controller;
      const { signal } = controller;
      if (cursor === null) {
        setIsLoading(true);
        setIsLoadingMore(false);
        setNextCursor(null);
        setItems([]);
      } else setIsLoadingMore(true);
      setErrorMessage(null);
      try {
        const page = await listItems({
          signal,
          cursor,
          limit: 100,
          ...(feedId ? { feedId } : {}),
          ...(folderId ? { folderId } : {}),
          ...(filters.q ? { q: filters.q } : {}),
          ...(filters.readMode === "unread" ? { read: false } : {}),
          ...(filters.starredOnly ? { starred: true } : {}),
        });
        if (signal.aborted) return;
        setItems((current) => {
          if (cursor === null) return page.items;
          // A similar story inserted inline may also appear on this page.
          const loaded = new Set(current.map((item) => item.id));
          return [
            ...current,
            ...page.items.filter((item) => !loaded.has(item.id)),
          ];
        });
        setNextCursor(page.nextCursor);
      } catch (error) {
        if (!signal.aborted) setErrorMessage(getErrorMessage(error));
      } finally {
        if (!signal.aborted) {
          pendingPage.current = null;
          setIsLoading(false);
          setIsLoadingMore(false);
        }
      }
    },
    [feedId, folderId, filters.q, filters.readMode, filters.starredOnly]
  );

  useEffect(() => {
    void loadPage(null);
    return () => {
      pendingPage.current?.abort();
      pendingPage.current = null;
    };
  }, [loadPage]);

  useEffect(() => {
    if (items.length === 0) {
      setActiveItemId("");
      setExpandedItemId(null);
      return;
    }

    if (!items.some((item) => item.id === activeItemId)) {
      setActiveItemId(items[0]?.id ?? "");
    }

    if (expandedItemId && !items.some((item) => item.id === expandedItemId)) {
      setExpandedItemId(null);
    }
  }, [activeItemId, expandedItemId, items]);

  useEffect(() => {
    if (
      errorMessage ||
      !nextCursor ||
      isLoadingMore ||
      isLoading ||
      items.length === 0
    ) {
      return;
    }

    if (lastVisible >= Math.max(0, items.length - 50))
      void loadPage(nextCursor);
  }, [
    errorMessage,
    isLoading,
    isLoadingMore,
    items.length,
    nextCursor,
    loadPage,
    lastVisible,
  ]);

  const updateScopeFilter = useCallback(
    (key: "feedId" | "folderId", value: string): void => {
      setSearchParams((current) => {
        const next = new URLSearchParams(current);
        if (value) {
          next.set(key, value);
        } else {
          next.delete(key);
        }
        return next;
      });
    },
    [setSearchParams]
  );

  const handleToggleRead = useCallback(async (item: Item): Promise<void> => {
    const updated = await updateItemState(item.id, {
      isRead: !item.isRead,
    });

    setItems((current) =>
      current.map((entry) => (entry.id === updated.id ? updated : entry))
    );
  }, []);

  const handleToggleStar = useCallback(async (item: Item): Promise<void> => {
    const updated = await updateItemState(item.id, {
      isStarred: !item.isStarred,
    });

    setItems((current) =>
      current.map((entry) => (entry.id === updated.id ? updated : entry))
    );
  }, []);

  const scrollItemToTop = useCallback((itemId: string): void => {
    const element = itemRefs.current[itemId];

    if (!element) {
      return;
    }

    const listElement = element.parentElement;
    const listStyles = listElement
      ? window.getComputedStyle(listElement)
      : null;
    const rowStyles = window.getComputedStyle(element);
    const rowGap = Number.parseFloat(
      listStyles?.rowGap ?? listStyles?.gap ?? "0"
    );
    const borderTop = Number.parseFloat(rowStyles.borderTopWidth || "0");
    const visualOffset = rowGap + borderTop + 6;
    const top =
      window.scrollY + element.getBoundingClientRect().top - visualOffset;

    window.scrollTo({
      behavior: "smooth",
      top: Math.max(0, top),
    });
  }, []);

  const selectItem = useCallback(
    (itemId: string, options?: { carryExpanded?: boolean }): void => {
      setActiveItemId(itemId);

      if (options?.carryExpanded) {
        setExpandedItemId(itemId);

        requestAnimationFrame(() => {
          scrollItemToTop(itemId);
        });

        return;
      }

      requestAnimationFrame(() => {
        itemRefs.current[itemId]?.scrollIntoView({
          block: "nearest",
        });
      });
    },
    [scrollItemToTop]
  );

  const handleToggleExpanded = useCallback(
    (itemId: string): void => {
      setActiveItemId(itemId);
      setExpandedItemId((current) => (current === itemId ? null : itemId));
      requestAnimationFrame(() => scrollItemToTop(itemId));
    },
    [scrollItemToTop]
  );

  const handleSelectSimilar = useCallback(
    (sourceItemId: string, similarItem: Item): void => {
      setItems((current) => {
        const existingIndex = current.findIndex(
          (item) => item.id === similarItem.id
        );

        if (existingIndex >= 0) {
          return current;
        }

        const sourceIndex = current.findIndex(
          (item) => item.id === sourceItemId
        );
        const insertIndex = sourceIndex >= 0 ? sourceIndex + 1 : current.length;

        return [
          ...current.slice(0, insertIndex),
          similarItem,
          ...current.slice(insertIndex),
        ];
      });
      setActiveItemId(similarItem.id);
      setExpandedItemId(similarItem.id);

      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          scrollItemToTop(similarItem.id);
        });
      });
    },
    [scrollItemToTop]
  );

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent): void {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;

      if (event.metaKey || event.ctrlKey || event.altKey) {
        return;
      }

      if (isInteractiveTarget(event.target)) {
        if (
          event.key === "Escape" &&
          document.activeElement instanceof HTMLElement
        ) {
          document.activeElement.blur();
        }

        return;
      }

      const activeIndex = items.findIndex((item) => item.id === activeItemId);
      const selectedItem =
        activeIndex >= 0 ? items[activeIndex] ?? null : items[0] ?? null;

      switch (key) {
        case "/":
          event.preventDefault();
          searchInputRef.current?.focus();
          searchInputRef.current?.select();
          return;
        case "Escape":
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
          return;
        case "a":
          event.preventDefault();
          setFilters((current) => ({
            ...current,
            readMode: "all",
          }));
          return;
        case "u":
          event.preventDefault();
          setFilters((current) => ({
            ...current,
            readMode: "unread",
          }));
          return;
        default:
          break;
      }

      if (!selectedItem) {
        return;
      }

      switch (key) {
        case "j":
        case "ArrowDown": {
          event.preventDefault();

          const nextItem =
            activeIndex >= 0
              ? items[activeIndex + 1] ?? null
              : items[0] ?? null;

          if (nextItem) {
            selectItem(nextItem.id, {
              carryExpanded: expandedItemId === selectedItem.id,
            });
          }

          return;
        }
        case "k":
        case "ArrowUp": {
          event.preventDefault();

          if (activeIndex <= 0) {
            selectItem(selectedItem.id);
            return;
          }

          const previousItem = items[activeIndex - 1] ?? null;

          if (previousItem) {
            selectItem(previousItem.id, {
              carryExpanded: expandedItemId === selectedItem.id,
            });
          }

          return;
        }
        case "Enter":
        case "o":
          event.preventDefault();
          handleToggleExpanded(selectedItem.id);
          return;
        case "m":
          event.preventDefault();
          void handleToggleRead(selectedItem);
          return;
        case "s":
          event.preventDefault();
          void handleToggleStar(selectedItem);
          return;
        default:
          return;
      }
    }

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [
    activeItemId,
    expandedItemId,
    items,
    selectItem,
    handleToggleExpanded,
    handleToggleRead,
    handleToggleStar,
  ]);

  return (
    <section className="screen-content">
      <header className="reader-header">
        <h1 className="section-kicker">~ / reader</h1>
        <div className="reader-keys">
          <span>
            <kbd>j</kbd> <kbd>k</kbd> move
          </span>
          <span>
            <kbd>o</kbd> open
          </span>
          <span>
            <kbd>m</kbd> read
          </span>
          <span>
            <kbd>s</kbd> star
          </span>
          <span>
            <kbd>/</kbd> search
          </span>
        </div>
      </header>

      <ReaderToolbar
        feeds={feeds}
        folders={folders}
        feedId={feedId}
        folderId={folderId}
        filters={filters}
        setFilters={setFilters}
        updateScopeFilter={updateScopeFilter}
        searchInputRef={searchInputRef}
      />
      {directoryError ? <p className="form-error">{directoryError}</p> : null}
      {errorMessage ? <p className="form-error">{errorMessage}</p> : null}
      {isLoading ? <p className="section-copy">Loading items...</p> : null}

      {items.length > 0 && (
        <div className="story-columns" aria-hidden="true">
          <span>Feed</span>
          <span>Story</span>
          <span>Published ↓</span>
        </div>
      )}
      <div
        className="story-list"
        role="list"
        ref={listRef}
        style={{ height: virtualizer.getTotalSize() }}
      >
        {rows.map(({ index, start, key }) => {
          const item = items[index]!;
          const isExpanded = expandedItemId === item.id;
          const isActive = item.id === activeItemId;

          return (
            <div
              className="story-slot"
              role="listitem"
              key={key}
              data-index={index}
              ref={virtualizer.measureElement}
              style={{ top: start - margin }}
            >
              <StoryRow
                item={item}
                isActive={isActive}
                isExpanded={isExpanded}
                itemRefs={itemRefs}
                handleToggleExpanded={handleToggleExpanded}
                handleSelectSimilar={handleSelectSimilar}
                handleToggleRead={handleToggleRead}
                handleToggleStar={handleToggleStar}
              />
            </div>
          );
        })}
      </div>

      {!isLoading && items.length === 0 ? (
        <p className="section-copy">No items match the current filters.</p>
      ) : null}

      {nextCursor ? (
        <div className="load-more-row">
          <button
            disabled={isLoadingMore}
            onClick={() => void loadPage(nextCursor)}
            type="button"
          >
            {isLoadingMore ? "loading..." : "load more"}
          </button>
          <span className="hint-text">cursor pagination</span>
        </div>
      ) : null}
    </section>
  );
}

function getErrorMessage(error: unknown): string {
  return getApiErrorMessage(error);
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.isContentEditable) {
    return true;
  }

  const tagName = target.tagName.toLowerCase();
  return (
    tagName === "a" ||
    tagName === "button" ||
    tagName === "input" ||
    tagName === "select" ||
    tagName === "textarea"
  );
}
