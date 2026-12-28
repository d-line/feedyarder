import {
  memo,
  type Dispatch,
  type SetStateAction,
  type RefObject,
} from "react";
import type { Feed, Folder } from "@feedyarder/contracts";

export interface ReaderFilters {
  q: string;
  readMode: "all" | "unread";
  starredOnly: boolean;
}

interface Props {
  feeds: Feed[];
  folders: Folder[];
  feedId: string;
  folderId: string;
  filters: ReaderFilters;
  setFilters: Dispatch<SetStateAction<ReaderFilters>>;
  updateScopeFilter: (key: "folderId" | "feedId", value: string) => void;
  searchInputRef: RefObject<HTMLInputElement | null>;
}

export const ReaderToolbar = memo(function ReaderToolbar({
  feeds,
  folders,
  feedId,
  folderId,
  filters,
  setFilters,
  updateScopeFilter,
  searchInputRef,
}: Props) {
  return (
    <div className="toolbar toolbar-stacked">
      <div className="toolbar">
        <button
          aria-pressed={filters.readMode === "unread"}
          className={
            filters.readMode === "unread"
              ? "toolbar-button toolbar-button-active"
              : "toolbar-button"
          }
          onClick={() =>
            setFilters((current) => ({
              ...current,
              readMode: "unread",
            }))
          }
          type="button"
        >
          unread
        </button>
        <button
          aria-pressed={filters.readMode === "all"}
          className={
            filters.readMode === "all"
              ? "toolbar-button toolbar-button-active"
              : "toolbar-button"
          }
          onClick={() =>
            setFilters((current) => ({
              ...current,
              readMode: "all",
            }))
          }
          type="button"
        >
          all
        </button>
        <button
          aria-pressed={filters.starredOnly}
          className={
            filters.starredOnly
              ? "toolbar-button toolbar-button-active"
              : "toolbar-button"
          }
          onClick={() =>
            setFilters((current) => ({
              ...current,
              starredOnly: !current.starredOnly,
            }))
          }
          type="button"
        >
          <span aria-hidden="true" className="story-star">★</span> starred
        </button>
      </div>

      <div className="toolbar">
        <label className="toolbar-filter">
          <span className="toolbar-label">folder</span>
          <select
            onChange={(event) =>
              updateScopeFilter("folderId", event.target.value)
            }
            value={folderId}
          >
            <option value="">all</option>
            {folders.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {folder.title}
              </option>
            ))}
          </select>
        </label>

        <label className="toolbar-filter">
          <span className="toolbar-label">feed</span>
          <select
            onChange={(event) =>
              updateScopeFilter("feedId", event.target.value)
            }
            value={feedId}
          >
            <option value="">all</option>
            {feeds.map((feed) => (
              <option key={feed.id} value={feed.id}>
                {feed.title ?? feed.feedUrl}
              </option>
            ))}
          </select>
        </label>

        <form
          className="toolbar-search"
          onSubmit={(event) => {
            event.preventDefault();
            const q = searchInputRef.current?.value.trim() ?? "";
            setFilters((current) => ({
              ...current,
              q,
            }));
          }}
        >
          <input
            aria-label="Search stories"
            placeholder="search stories"
            ref={searchInputRef}
            type="search"
          />
          <button type="submit">search</button>
        </form>
      </div>
    </div>
  );
});
