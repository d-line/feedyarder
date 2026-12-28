import { useWindowVirtualizer, measureElement } from "@tanstack/react-virtual";
import type { Item } from "@feedyarder/contracts";
import { useCallback, useLayoutEffect, useRef, useState } from "react";

export function useStoryWindow(items: Item[]) {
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

  const getItemKey = useCallback((index: number) => items[index]!.id, [items]);
  const virtualizer = useWindowVirtualizer<HTMLDivElement>({
    count: items.length,
    getItemKey,
    estimateSize: () => 45,
    overscan: 10,
    scrollPaddingStart: 6,
    scrollMargin: margin,
    measureElement: (element, entry, instance) =>
      measureElement(element, entry, instance) ||
      instance.options.estimateSize(instance.indexFromElement(element)),
  });

  const rows = virtualizer.getVirtualItems();
  return { listRef, margin, rows, virtualizer };
}
