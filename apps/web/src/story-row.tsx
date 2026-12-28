import { memo } from "react";
import type { Item } from "@feedyarder/contracts";
import { RelativeTime } from "./relative-time.js";
import { StoryExpandedCard } from "./story-expanded-card.js";

interface Props {
  item: Item;
  isActive: boolean;
  isExpanded: boolean;
  handleToggleExpanded: (id: string) => void;
  handleSelectSimilar: (id: string, item: Item) => void;
  handleToggleRead: (item: Item) => void;
  handleToggleStar: (item: Item) => void;
}
export const StoryRow = memo(function StoryRow({
  item,
  isActive,
  isExpanded,
  handleToggleExpanded,
  handleSelectSimilar,
  handleToggleRead,
  handleToggleStar,
}: Props) {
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
    >
      <button
        className="story-collapsed story-collapsed-button"
        aria-expanded={isExpanded}
        onClick={() => handleToggleExpanded(item.id)}
        type="button"
      >
        <span className="story-active-marker" aria-hidden="true">
          {isActive ? "❯" : item.isRead ? "" : "•"}
        </span>
        <span className="story-feed">{item.feedTitle ?? "unknown-feed"}</span>
        <span className="story-title">
          {item.isStarred && <span className="story-star" role="img" aria-label="starred">★ </span>}
          {item.title ?? "(untitled item)"}
        </span>
        <span className="story-time">
          {item.publishedAt ? (
            <RelativeTime value={item.publishedAt} />
          ) : (
            "(no pub date)"
          )}
        </span>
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
