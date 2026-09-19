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

/**
 * Reveal every `[data-reveal]` element under the document as it scrolls into
 * view. One observer for the whole page, for markup that marks itself with an
 * attribute instead of taking a ref. Siblings revealed together are staggered
 * slightly so a grid reads as a sequence rather than a flash.
 */
export function useRevealAll(): void {
  useEffect(() => {
    const elements = [...document.querySelectorAll<HTMLElement>('[data-reveal]')];
    if (typeof IntersectionObserver === 'undefined') {
      for (const element of elements) element.classList.add('is-visible');
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      const arriving = entries.filter(entry => entry.isIntersecting);
      arriving.forEach((entry, index) => {
        const element = entry.target as HTMLElement;
        element.style.transitionDelay = `${Math.min(index, 5) * 70}ms`;
        element.classList.add('is-visible');
        observer.unobserve(element);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    for (const element of elements) observer.observe(element);
    return () => { observer.disconnect(); };
  }, []);
}
