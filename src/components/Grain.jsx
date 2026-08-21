"use client";

/* Both overlays are pure CSS off --alt: no JS runs per frame, the compositor
   just re-reads the custom property the altitude system already wrote.
   Opacity is the only thing that changes, so neither layer ever repaints. */
export default function Grain() {
  return (
    <>
      <div className="vignette" aria-hidden="true" />

      <svg className="grain" aria-hidden="true" focusable="false">
        <filter id="serac-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.78"
            numOctaves="3"
            stitchTiles="stitch"
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#serac-grain)" />
      </svg>
    </>
  );
}
