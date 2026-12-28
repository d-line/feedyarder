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
  searchInput: string;
  setSearchInput: (value: string) => void;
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
  searchInput,
  setSearchInput,
  searchInputRef,
}: Props) {
  return (
    <div className="toolbar toolbar-stacked">
      <div className="toolbar">
        <span className="toolbar-label">view</span>
        <button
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
          starred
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
            setFilters((current) => ({
              ...current,
              q: searchInput.trim(),
            }));
          }}
        >
          <input
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="search items"
            ref={searchInputRef}
            type="search"
            value={searchInput}
          />
          <button type="submit">search</button>
        </form>
      </div>
    </div>
  );
});
