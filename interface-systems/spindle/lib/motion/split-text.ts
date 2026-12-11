/* ==========================================================================
   Custom text splitter (the brief allows SplitText or a custom splitter).
   We ship a custom one: no plugin dependency, and it produces the exact
   mask/word structure the reveal grammar needs:

     <span class="line-mask"><span class="line-inner">
       <span class="word">Talk</span> <span class="word"><em>to</em> …</span>
     </span></span>

   Italic (<em>) words get an extra delay via data-italic="1" so the timeline
   can stagger them (+120ms per §6.4).
   ========================================================================== */

export interface SplitOptions {
  /** Treat each entry as its own masked line. */
  lines: string[];
  /** Wrap every word in a span (for word-level animation). */
  words?: boolean;
  className?: string;
}

export interface SplitResult {
  root: HTMLElement;
  lines: HTMLElement[];
  words: HTMLElement[];
  italics: HTMLElement[];
  revert: () => void;
}

export function splitText(el: HTMLElement, options: SplitOptions): SplitResult {
  const original = el.innerHTML;
  el.classList.add('split-ready');

  const lines: HTMLElement[] = [];
  const words: HTMLElement[] = [];
  const italics: HTMLElement[] = [];

  el.innerHTML = '';
  const frag = document.createDocumentFragment();

  options.lines.forEach((lineHTML, li) => {
    const mask = document.createElement('span');
    mask.className = 'line-mask';
    const inner = document.createElement('span');
    inner.className = 'line-inner';
    inner.dataset.line = String(li);

    // Parse the line's HTML (may contain <em>) into a temp container.
    const tmp = document.createElement('div');
    tmp.innerHTML = lineHTML;

    const walk = (node: Node, parent: HTMLElement) => {
      node.childNodes.forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const text = child.textContent ?? '';
          const parts = text.split(/(\s+)/);
          parts.forEach((part) => {
            if (part === '') return;
            if (/^\s+$/.test(part)) {
              parent.appendChild(document.createTextNode(' '));
              return;
            }
            const w = document.createElement('span');
            w.className = 'word';
            w.textContent = part;
            parent.appendChild(w);
            words.push(w);
          });
        } else if (child instanceof HTMLElement) {
          const clone = child.cloneNode(true) as HTMLElement;
          parent.appendChild(clone);
          if (clone.tagName === 'EM') {
            clone.dataset.italic = '1';
            italics.push(clone);
          }
          // Recurse so words inside <em> also get wrapped.
          walkChildren(clone);
        }
      });
    };

    const walkChildren = (container: HTMLElement) => {
      Array.from(container.childNodes).forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) {
          const text = child.textContent ?? '';
          container.textContent = '';
          const parts = text.split(/(\s+)/);
          parts.forEach((part) => {
            if (part === '') return;
            if (/^\s+$/.test(part)) {
              container.appendChild(document.createTextNode(' '));
              return;
            }
            const w = document.createElement('span');
            w.className = 'word';
            w.textContent = part;
            container.appendChild(w);
            words.push(w);
          });
        }
      });
    };

    walk(tmp, inner);
    mask.appendChild(inner);
    frag.appendChild(mask);
    lines.push(inner);
  });

  el.appendChild(frag);

  return {
    root: el,
    lines,
    words,
    italics,
    revert: () => {
      el.innerHTML = original;
      el.classList.remove('split-ready');
    },
  };
}

/**
 * Build the headline reveal tween for a split element.
 * Lines rise from yPercent 110 -> 0 (expo.out, 90ms stagger); italic lines get
 * an extra 120ms. Returns the tween so callers can compose it.
 */
export function headlineReveal(
  gsap: typeof import('gsap').gsap,
  split: SplitResult,
): gsap.core.Tween {
  return gsap.fromTo(
    split.lines,
    { yPercent: 110 },
    {
      yPercent: 0,
      duration: 0.9,
      ease: 'expo.out',
      stagger: 0.09,
      ...(split.italics.length ? { delay: 0.12 } : {}),
    },
  );
}