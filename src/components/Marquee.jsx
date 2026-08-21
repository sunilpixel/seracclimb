"use client";

import { useRef } from "react";
import { gsap, useGSAP, ScrollTrigger } from "@/lib/gsap";

const TERMS = [
  "Serac",
  "Cornice",
  "Bergschrund",
  "The col",
  "Fixed line",
  "Summit window",
  "Bottled O₂",
];

function Run({ hidden }) {
  return (
    <div className="marquee-item" aria-hidden={hidden ? "true" : undefined}>
      {TERMS.map((term, i) => (
        <span key={term}>
          <span className={i % 3 === 1 ? "marquee-ghost" : undefined}>
            {term}
          </span>
          <span className="marquee-sep"> ◆ </span>
        </span>
      ))}
    </div>
  );
}

export default function Marquee() {
  const root = useRef(null);
  const trackRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const track = trackRef.current;

        /* Two identical runs, so -50% lands exactly back on the start. */
        const loop = gsap.to(track, {
          xPercent: -50,
          duration: 28,
          ease: "none",
          repeat: -1,
        });

        let settle;

        const trigger = ScrollTrigger.create({
          trigger: root.current,
          start: "top bottom",
          end: "bottom top",
          onUpdate: (self) => {
            const velocity = self.getVelocity();

            /* Signed, so scrolling up genuinely runs the band backwards and
               leans the type the other way. */
            const drive = gsap.utils.clamp(-7, 7, velocity / 260);
            const lean = gsap.utils.clamp(-16, 16, velocity / 190);

            loop.timeScale(drive === 0 ? 1 : drive);

            gsap.to(track, {
              skewX: lean,
              duration: 0.5,
              ease: "power3.out",
              overwrite: "auto",
            });

            clearTimeout(settle);
            settle = setTimeout(() => {
              gsap.to(loop, {
                timeScale: 1,
                duration: 0.8,
                ease: "power2.out",
                overwrite: true,
              });
              gsap.to(track, {
                skewX: 0,
                duration: 0.6,
                ease: "power3.out",
                overwrite: "auto",
              });
            }, 160);
          },
        });

        return () => {
          clearTimeout(settle);
          trigger.kill();
          loop.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section className="marquee-band seam seam-b" ref={root}>
      <div className="marquee">
        <div className="marquee-track" ref={trackRef}>
          <Run />
          <Run hidden />
        </div>
      </div>
    </section>
  );
}
