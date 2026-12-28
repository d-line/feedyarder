import {
  useWindowVirtualizer,
  measureElement,
  defaultRangeExtractor,
  type Range,
} from "@tanstack/react-virtual";
import type { Item } from "@feedyarder/contracts";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";

export function useStoryWindow(items: Item[], expandedId: string | null) {
  const listRef = useRef<HTMLDivElement>(null);
  const [margin, setMargin] = useState(0);
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const update = () =>
      setMargin(list.getBoundingClientRect().top + window.scrollY);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [items.length]);

  // Pin the open article so scrolling away never unloads its player.
  const expandedIndex = useMemo(
    () =>
      expandedId === null
        ? -1
        : items.findIndex((item) => item.id === expandedId),
    [items, expandedId]
  );
  const rangeExtractor = useCallback(
    (range: Range) => {
      const indices = defaultRangeExtractor(range);
      if (expandedIndex >= 0 && !indices.includes(expandedIndex)) {
        indices.push(expandedIndex);
        indices.sort((a, b) => a - b);
      }
      return indices;
    },
    [expandedIndex]
  );

  const getItemKey = useCallback((index: number) => items[index]!.id, [items]);
  const virtualizer = useWindowVirtualizer<HTMLDivElement>({
    count: items.length,
    useFlushSync: false,
    rangeExtractor,
    getItemKey,
    estimateSize: () => (window.innerWidth <= 768 ? 86 : 45),
    overscan: 10,
    scrollPaddingStart: 6,
    scrollMargin: margin,
    measureElement: (element, entry, instance) =>
      measureElement(element, entry, instance) ||
      instance.options.estimateSize(instance.indexFromElement(element)),
  });

  // ResizeObserver handles late media loads. Measure accordion transitions
  // synchronously so navigation uses the new heights before the next paint.
  const previous = useRef<string | null>(null);
  useLayoutEffect(() => {
    const oldId = previous.current;
    previous.current = expandedId;
    if (oldId === expandedId) return;
    for (const id of [oldId, expandedId]) {
      if (id === null) continue;
      const index = items.findIndex((item) => item.id === id);
      if (index < 0) continue;
      const element = virtualizer.elementsCache.get(id);
      virtualizer.resizeItem(
        index,
        element?.offsetHeight || virtualizer.options.estimateSize(index)
      );
    }
  }, [expandedId, items, virtualizer]);

  const rows = virtualizer.getVirtualItems();
  return { listRef, margin, rows, virtualizer };
}
