"use client";

import { useEffect, useState } from "react";

export function useIntersectionVisible(options?: IntersectionObserverInit) {
  const [node, setNode] = useState<Element | null>(null);
  const [isVisible, setIsVisible] = useState(
    typeof window !== "undefined" && typeof IntersectionObserver === "undefined",
  );
  const root = options?.root ?? null;
  const rootMargin = options?.rootMargin ?? "0px";
  const threshold = options?.threshold ?? 0;

  useEffect(() => {
    if (!node) {
      return;
    }

    if (typeof IntersectionObserver === "undefined") {
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      const entry = entries[0];
      setIsVisible(Boolean(entry?.isIntersecting));
    }, { root, rootMargin, threshold });

    observer.observe(node);

    return () => {
      observer.disconnect();
    };
  }, [node, root, rootMargin, threshold]);

  return {
    setNode,
    isVisible,
  };
}
