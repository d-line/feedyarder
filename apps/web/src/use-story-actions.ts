import { invalidateSimilarItem } from "./similar-cache.js";
import {
  useCallback,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from "react";
import type { Item } from "@feedyarder/contracts";
import { getApiErrorMessage, updateItemState } from "./api-client.js";

type Flags = Pick<Item, "isRead" | "isStarred">;

interface Write {
  confirmed: Flags;
  visible: Flags;
  queued: Partial<Flags>;
}

export function useStoryActions(setItems: Dispatch<SetStateAction<Item[]>>) {
  const writes = useRef(new Map<string, Write>());
  const [writeError, setWriteError] = useState<string | null>(null);
  // A list request started before a PATCH settled may return stale flags.
  const duringLoad = useRef<Map<string, Flags> | null>(null);

  const beginPage = useCallback(() => {
    const changes = new Map<string, Flags>();
    for (const [id, write] of writes.current) changes.set(id, write.visible);
    duringLoad.current = changes;
    return changes;
  }, []);

  const apply = useCallback(
    (id: string, flags: Flags) => {
      duringLoad.current?.set(id, flags);
      setItems((current) =>
        current.map((item) => (item.id === id ? { ...item, ...flags } : item))
      );
    },
    [setItems]
  );

  const toggle = useCallback(
    async (item: Item, field: keyof Flags) => {
      const { id, isRead, isStarred } = item;
      const pending = writes.current.get(id);
      const write: Write = pending ?? {
        confirmed: { isRead, isStarred },
        visible: { isRead, isStarred },
        queued: {},
      };
      const value = !write.visible[field];
      write.queued[field] = value;
      write.visible = { ...write.visible, [field]: value };
      setWriteError(null);
      apply(id, write.visible);
      if (pending) return;

      // One in-flight request per story. Later presses replace queued values.
      writes.current.set(id, write);
      while (Object.keys(write.queued).length) {
        const patch = write.queued;
        write.queued = {};
        try {
          const updated = await updateItemState(id, patch);
          invalidateSimilarItem(id);
          write.confirmed = {
            isRead: updated.isRead,
            isStarred: updated.isStarred,
          };
        } catch (error) {
          setWriteError(
            "Could not save story changes. " + getApiErrorMessage(error)
          );
        }
        const next = { ...write.confirmed, ...write.queued };
        if (
          next.isRead !== write.visible.isRead ||
          next.isStarred !== write.visible.isStarred
        )
          apply(id, next);
        write.visible = next;
      }
      writes.current.delete(id);
    },
    [apply]
  );

  const handleToggleRead = useCallback(
    (item: Item) => toggle(item, "isRead"),
    [toggle]
  );
  const handleToggleStar = useCallback(
    (item: Item) => toggle(item, "isStarred"),
    [toggle]
  );
  return {
    handleToggleRead,
    handleToggleStar,
    writeError,
    beginPage,
    duringLoad,
  };
}
