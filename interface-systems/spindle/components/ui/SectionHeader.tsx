'use client';

import { useEffect, useRef } from 'react';
import { gsap } from '@/lib/motion/gsap-setup';
import { splitText } from '@/lib/motion/split-text';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useInView } from '@/hooks/useInView';

/**
 * SectionHeader (§5.1): hairline row [index / LABEL] + rule that draws itself,
 * eyebrow, masked-line H2 reveal (italic words +120ms), optional body.
 * Reveals fire once on entry (top 85%).
 */
export function SectionHeader({
  index,
  label,
  titleLines,
  body,
  centered = false,
  id,
  className = '',
}: {
  index: string;
  label: string;
  titleLines: string[];
  body?: string;
  centered?: boolean;
  id?: string;
  className?: string;
}) {
  const h2Ref = useRef<HTMLHeadingElement>(null);
  const ruleRef = useRef<HTMLSpanElement>(null);
  const bodyRef = useRef<HTMLParagraphElement>(null);
  const reduced = useReducedMotion();
  const [viewRef, inView] = useInView<HTMLDivElement>({ once: true, threshold: 0.3 });

  useEffect(() => {
    const h2 = h2Ref.current;
    if (!h2) return;
    const split = splitText(h2, { lines: titleLines });

    if (reduced) {
      // Fade-only reveal.
      gsap.set(split.lines, { yPercent: 0, opacity: 1 });
      return () => split.revert();
    }

    const ctx = gsap.context(() => {
      gsap.fromTo(
        split.lines,
        { yPercent: 110 },
        {
          yPercent: 0,
          duration: 0.9,
          ease: 'expo.out',
          stagger: 0.09,
          scrollTrigger: { trigger: h2, start: 'top 85%', once: true },
        },
      );
      if (split.italics.length) {
        gsap.fromTo(
          split.italics,
          { opacity: 0.4 },
          { opacity: 1, duration: 0.5, delay: 0.12 + 0.09 * (split.lines.length - 1), stagger: 0.05 },
        );
      }
      if (ruleRef.current) {
        gsap.fromTo(
          ruleRef.current,
          { scaleX: 0 },
          { scaleX: 1, duration: 0.9, ease: 'expo.out', scrollTrigger: { trigger: ruleRef.current, start: 'top 92%', once: true } },
        );
      }
      if (bodyRef.current) {
        gsap.fromTo(
          bodyRef.current,
          { y: 24, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7, ease: 'power3.out', scrollTrigger: { trigger: bodyRef.current, start: 'top 88%', once: true } },
        );
      }
    }, h2);

    return () => {
      ctx.revert();
      split.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

  useEffect(() => {
    if (inView && ruleRef.current) ruleRef.current.classList.add('is-drawn');
  }, [inView]);

  return (
    <div ref={viewRef} className={`${centered ? 'text-center' : ''} ${className}`}>
      <div className={`hairline-row mb-8 ${centered ? 'justify-center' : ''}`}>
        <span className="mono-label">
          {index} / {label}
        </span>
        <span ref={ruleRef} className="hairline-rule" aria-hidden="true" />
      </div>
      <h2 ref={h2Ref} id={id} className="h-display-lg text-[var(--text-1)]">
        {titleLines.map((l, i) => (
          <span key={i} className="block">
            <span dangerouslySetInnerHTML={{ __html: l }} />
          </span>
        ))}
      </h2>
      {body && (
        <p
          ref={bodyRef}
          className={`body-copy mt-[var(--stack-heading)] ${centered ? 'mx-auto' : ''}`}
        >
          {body}
        </p>
      )}
    </div>
  );
}