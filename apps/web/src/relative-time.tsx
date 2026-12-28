import { memo, useEffect, useMemo, useRef, useState } from "react";

const formatter = new Intl.RelativeTimeFormat("en");
const units = [
  ["year", 365 * 86400],
  ["month", 30 * 86400],
  ["day", 86400],
  ["hour", 3600],
  ["minute", 60],
] as const;

function formatTime(timestamp: number, now: number) {
  const seconds = (timestamp - now) / 1000;
  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) {
      return formatter.format(Math.trunc(seconds / size), unit);
    }
  }
  return seconds > 0 ? "in a few seconds" : "just now";
}

// All mounted timestamps share one observer and one minute timer.
const updates = new Map<Element, (now: number) => void>();
const visible = new Set<Element>();
let observer: IntersectionObserver | undefined;
let timer: number | undefined;

function subscribe(element: Element, update: (now: number) => void) {
  if (!updates.size) {
    timer = window.setInterval(() => {
      const now = Date.now();
      for (const node of visible) updates.get(node)?.(now);
    }, 60000);
    if (typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver((entries) => {
        for (const { target, isIntersecting } of entries) {
          if (isIntersecting && updates.has(target)) {
            visible.add(target);
            updates.get(target)?.(Date.now());
          } else visible.delete(target);
        }
      });
    }
  }
  updates.set(element, update);
  if (observer) observer.observe(element);
  else visible.add(element);
  return () => {
    observer?.unobserve(element);
    visible.delete(element);
    updates.delete(element);
    if (!updates.size) {
      window.clearInterval(timer);
      observer?.disconnect();
      observer = undefined;
    }
  };
}

export const RelativeTime = memo(function RelativeTime({
  value,
}: {
  value: string;
}) {
  const ref = useRef<HTMLTimeElement>(null);
  const timestamp = useMemo(() => Date.parse(value), [value]);
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    if (ref.current) return subscribe(ref.current, setNow);
  }, []);
  return (
    <time ref={ref} dateTime={value}>
      {Number.isFinite(timestamp) ? formatTime(timestamp, now) : "Invalid date"}
    </time>
  );
});
