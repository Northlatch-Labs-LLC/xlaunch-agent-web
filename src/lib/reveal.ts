/**
 * Reveal an element the first time it scrolls into view.
 *
 * The hidden state lives in CSS under `.reveal`, and it applies only when the
 * visitor has not asked for reduced motion, so content is never hidden from
 * someone whose browser will not run the animation. With no
 * IntersectionObserver the element is shown at once.
 */

import { useEffect, useRef, type RefObject } from 'react';

export function useReveal<T extends HTMLElement>(): RefObject<T | null> {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    if (typeof IntersectionObserver === 'undefined') {
      element.classList.add('is-visible');
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    }, { threshold: 0.15, rootMargin: '0px 0px -8% 0px' });
    observer.observe(element);
    return () => { observer.disconnect(); };
  }, []);
  return ref;
}
