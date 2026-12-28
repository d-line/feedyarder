import type { Feed } from "@feedyarder/contracts";
import { memo, useId, useLayoutEffect, useMemo, useRef, useState } from "react";

interface Props {
  feeds: Feed[];
  feedId: string;
  updateScopeFilter: (key: "feedId", value: string) => void;
}

const label = (feed: Feed) => feed.title ?? feed.feedUrl;

export const FeedSelector = memo(function FeedSelector({
  feeds,
  feedId,
  updateScopeFilter,
}: Props) {
  const listId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const selected = useMemo(
    () => (feedId ? feeds.find((feed) => feed.id === feedId) : undefined),
    [feeds, feedId]
  );
  const options = useMemo(() => {
    if (query === null) return [];
    const term = query.trim().toLowerCase();
    const matches = term ? [] : [{ id: "", title: "all" }];
    for (const feed of feeds) {
      if (
        !term ||
        label(feed).toLowerCase().includes(term) ||
        feed.feedUrl?.toLowerCase().includes(term)
      ) {
        matches.push({ id: feed.id, title: label(feed) });
        if (matches.length === 30) break;
      }
    }
    return matches;
  }, [feeds, query]);
  const open = query !== null;
  const activeId = options[active] ? listId + "-" + active : undefined;
  useLayoutEffect(() => {
    if (activeId)
      document.getElementById(activeId)?.scrollIntoView?.({ block: "nearest" });
  }, [activeId]);
  function choose(id: string) {
    updateScopeFilter("feedId", id);
    input.current?.blur();
  }
  return (
    <div className="toolbar-filter">
      <label htmlFor={listId + "-input"} className="toolbar-label">
        feed
      </label>
      <div className="feed-selector">
        <input
          ref={input}
          id={listId + "-input"}
          role="combobox"
          autoComplete="off"
          aria-autocomplete="list"
          aria-controls={open ? listId : undefined}
          aria-expanded={open}
          aria-activedescendant={activeId}
          placeholder="find feed"
          value={query ?? (selected ? label(selected) : feedId || "all")}
          onFocus={() => {
            setQuery("");
            setActive(0);
          }}
          onBlur={() => setQuery(null)}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") input.current?.blur();
            if (event.key === "Enter") {
              event.preventDefault();
              const option = options[active];
              if (option) choose(option.id);
            }
            if (event.key === "ArrowDown" || event.key === "ArrowUp") {
              event.preventDefault();
              const step = event.key === "ArrowDown" ? 1 : -1;
              setActive(
                Math.max(0, Math.min(active + step, options.length - 1))
              );
            }
          }}
        />
        {open && (
          <div
            className="feed-options"
            id={listId}
            role="listbox"
            aria-label="Feeds"
          >
            {options.map((option, index) => (
              <div
                key={option.id}
                id={listId + "-" + index}
                role="option"
                aria-selected={index === active}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option.id)}
              >
                {option.title}
              </div>
            ))}
            {!options.length && <div role="status">No matching feeds</div>}
          </div>
        )}
      </div>
    </div>
  );
});
