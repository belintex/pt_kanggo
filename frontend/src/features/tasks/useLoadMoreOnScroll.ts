import { useEffect, useRef, type RefObject } from 'react';

type UseLoadMoreOnScrollOptions = {
  rootRef?: RefObject<Element | null>;
  sentinelRef: RefObject<Element | null>;
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => void;
  enabled?: boolean;
  rootMargin?: string;
};

export function useLoadMoreOnScroll({
  rootRef,
  sentinelRef,
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  enabled = true,
  rootMargin = '120px',
}: UseLoadMoreOnScrollOptions) {
  const fetchRef = useRef(fetchNextPage);
  const hasNextRef = useRef(hasNextPage);
  const fetchingRef = useRef(isFetchingNextPage);

  useEffect(() => {
    fetchRef.current = fetchNextPage;
    hasNextRef.current = hasNextPage;
    fetchingRef.current = isFetchingNextPage;
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  useEffect(() => {
    if (!enabled || !hasNextPage) return;

    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry?.isIntersecting) return;
        if (!hasNextRef.current || fetchingRef.current) return;
        fetchRef.current();
      },
      {
        root: rootRef?.current ?? null,
        rootMargin,
        threshold: 0,
      },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [enabled, hasNextPage, rootMargin, rootRef, sentinelRef]);
}
