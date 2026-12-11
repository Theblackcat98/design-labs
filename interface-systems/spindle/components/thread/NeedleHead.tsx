'use client';

/**
 * Needle head: the 6px glowing dot + 24px radial halo that rides the drawn end
 * of the master thread. Positioned in document coordinates by useMasterThread
 * (which also publishes viewport coords as --head-x/--head-y for the orb and
 * the particle field).
 */
export function NeedleHead({
  needleRef,
  haloRef,
}: {
  needleRef: React.RefObject<HTMLDivElement | null>;
  haloRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <>
      <div ref={haloRef} className="thread-halo" aria-hidden="true" />
      <div ref={needleRef} className="thread-needle" aria-hidden="true" />
    </>
  );
}