"use client";

import { useRef } from "react";
import { gsap, useGSAP } from "@/lib/gsap";

const TARGETS = "a, button, [data-cursor]";

export default function Cursor() {
  const dotRef = useRef(null);
  const ringRef = useRef(null);
  const labelRef = useRef(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    /* A hover-capable fine pointer is a condition, not an if: plug in a mouse
       and it appears, unplug it and matchMedia reverts it cleanly. A lagging
       ring is still motion, so reduced-motion drops it and the CSS hands the
       native cursor back under exactly the same query. */
    mm.add(
      "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
      () => {
        const dot = dotRef.current;
        const ring = ringRef.current;
        const label = labelRef.current;

        gsap.set([dot, ring], { autoAlpha: 0, xPercent: 0, yPercent: 0 });

        /* Two durations is the whole trick: the ring lags the dot, so the
           cursor has weight instead of being a second mouse pointer. */
        const dotX = gsap.quickTo(dot, "x", { duration: 0.12, ease: "power3" });
        const dotY = gsap.quickTo(dot, "y", { duration: 0.12, ease: "power3" });
        const ringX = gsap.quickTo(ring, "x", { duration: 0.55, ease: "power3" });
        const ringY = gsap.quickTo(ring, "y", { duration: 0.55, ease: "power3" });

        let shown = false;

        const onMove = (event) => {
          if (!shown) {
            shown = true;
            gsap.to([dot, ring], { autoAlpha: 1, duration: 0.3 });
          }
          dotX(event.clientX);
          dotY(event.clientY);
          ringX(event.clientX);
          ringY(event.clientY);
        };

        const onOver = (event) => {
          const hit = event.target.closest?.(TARGETS);
          const tag = hit?.dataset?.cursor;

          gsap.to(ring, {
            scale: hit ? 2.4 : 1,
            duration: 0.45,
            ease: "power3.out",
            overwrite: "auto",
          });
          gsap.to(dot, {
            scale: hit ? 0.4 : 1,
            duration: 0.45,
            ease: "power3.out",
            overwrite: "auto",
          });

          if (tag) label.textContent = tag;
          gsap.to(label, {
            autoAlpha: tag ? 1 : 0,
            /* The label lives inside the ring, so it has to be scaled back by
               exactly what the ring gained or the word balloons with it. */
            scale: hit ? 1 / 2.4 : 1,
            duration: 0.3,
            overwrite: "auto",
          });
        };

        const onLeave = () => {
          shown = false;
          gsap.to([dot, ring], { autoAlpha: 0, duration: 0.25 });
        };

        window.addEventListener("pointermove", onMove, { passive: true });
        document.addEventListener("pointerover", onOver);
        document.addEventListener("pointerleave", onLeave);

        return () => {
          window.removeEventListener("pointermove", onMove);
          document.removeEventListener("pointerover", onOver);
          document.removeEventListener("pointerleave", onLeave);
        };
      },
    );

    return () => mm.revert();
  }, []);

  return (
    <div aria-hidden="true">
      <div className="cursor cursor-ring" ref={ringRef}>
        <span className="cursor-label" ref={labelRef} />
      </div>
      <div className="cursor cursor-dot" ref={dotRef} />
    </div>
  );
}
