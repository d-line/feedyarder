import { useCallback, memo, type RefObject } from "react";
import type { Item } from "@feedyarder/contracts";
import moment from "moment";
import { StoryExpandedCard } from "./story-expanded-card.js";

interface Props {
  item: Item;
  isActive: boolean;
  isExpanded: boolean;
  itemRefs: RefObject<Record<string, HTMLElement | null>>;
  paginationRef: RefObject<HTMLButtonElement | null> | null;
  handleToggleExpanded: (id: string) => void;
  handleSelectSimilar: (id: string, item: Item) => void;
  handleToggleRead: (item: Item) => void;
  handleToggleStar: (item: Item) => void;
}
export const StoryRow = memo(function StoryRow({
  item,
  isActive,
  isExpanded,
  itemRefs,
  paginationRef,
  handleToggleExpanded,
  handleSelectSimilar,
  handleToggleRead,
  handleToggleStar,
}: Props) {
  const registerRow = useCallback(
    (element: HTMLElement | null) => {
      if (element) itemRefs.current[item.id] = element;
      else delete itemRefs.current[item.id];
    },
    [itemRefs, item.id]
  );
  return (
    <article
      className={
        item.isRead
          ? isActive
            ? "story-row story-row-read story-row-active"
            : "story-row story-row-read"
          : isActive
          ? "story-row story-row-active"
          : "story-row"
      }
      ref={registerRow}
    >
      <button
        className="story-collapsed story-collapsed-button"
        onClick={() => handleToggleExpanded(item.id)}
        ref={paginationRef}
        type="button"
      >
        <span className="story-active-marker">{isActive ? ">" : " "}</span>
        <span className="story-feed">{item.feedTitle ?? "unknown-feed"}</span>
        <span className="story-title">{item.title ?? "(untitled item)"}</span>
        <span className="story-time">{formatItemTimestamp(item)}</span>
      </button>

      {isExpanded ? (
        <StoryExpandedCard
          item={item}
          onSelectSimilar={(similarItem) =>
            handleSelectSimilar(item.id, similarItem)
          }
          onToggleRead={handleToggleRead}
          onToggleStar={handleToggleStar}
        />
      ) : null}
    </article>
  );
});
function formatRelativeTimestamp(value: string): string {
  return moment(value).fromNow();
}

function formatItemTimestamp(item: Item): string {
  return item.publishedAt
    ? formatRelativeTimestamp(item.publishedAt)
    : "(no pub date)";
}
