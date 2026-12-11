'use client';

import { forwardRef, type AnchorHTMLAttributes, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { useMagnetic } from '@/hooks/useMagnetic';
import { track } from '@/lib/analytics';

/** Styling/behavior props shared by the button and link variants. */
interface ButtonStyleProps {
  variant?: 'primary' | 'ghost' | 'link';
  size?: 'sm' | 'md' | 'lg';
  magnetic?: boolean;
  /** Analytics id for cta_click tracking. */
  analyticsId?: string;
}

export interface ButtonProps
  extends ButtonHTMLAttributes<HTMLButtonElement>,
    ButtonStyleProps {
  children: ReactNode;
}

/**
 * Button (§5.2). Primary is magnetic + light sweep; ghost is hairline;
 * link draws an underline left-to-right on hover.
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', size = 'md', magnetic = false, analyticsId, className = '', children, onClick, ...rest },
  ref,
) {
  const magneticRef = useMagnetic<HTMLButtonElement>(12);

  const setRefs = (el: HTMLButtonElement | null) => {
    // Merge the forwarded ref with the magnetic ref.
    if (typeof ref === 'function') ref(el);
    else if (ref) ref.current = el;
    if (magnetic) magneticRef.current = el;
  };

  return (
    <button
      {...rest}
      ref={setRefs}
      className={`btn btn-${variant} btn-${size} ${className}`}
      onClick={(e) => {
        if (analyticsId) track({ name: 'cta_click', props: { id: analyticsId, label: String(children) } });
        onClick?.(e);
      }}
    >
      {children}
    </button>
  );
});

/** Anchor variant with identical styling (for href-based CTAs). */
export function ButtonLink({
  variant = 'primary',
  size = 'md',
  magnetic = false,
  analyticsId,
  className = '',
  children,
  href,
  onClick,
  ...rest
}: AnchorHTMLAttributes<HTMLAnchorElement> & ButtonStyleProps & { href: string }) {
  const magneticRef = useMagnetic<HTMLAnchorElement>(12);
  return (
    <a
      {...rest}
      href={href}
      ref={magnetic ? magneticRef : undefined}
      className={`btn btn-${variant} btn-${size} ${className}`}
      onClick={(e) => {
        if (analyticsId) track({ name: 'cta_click', props: { id: analyticsId, label: String(children) } });
        onClick?.(e);
      }}
    >
      {children}
    </a>
  );
}