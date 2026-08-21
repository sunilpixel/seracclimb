"use client";

import { useRef } from "react";
import { gsap, useGSAP, ScrollTrigger, READY_EVENT } from "@/lib/gsap";

const SUMMIT = 8849;

export default function Preloader() {
  const root = useRef(null);
  const countRef = useRef(null);

  useGSAP(
    () => {
      const body = document.body;
      let released = false;

      const release = () => {
        if (released) return;
        released = true;
        body.dataset.locked = "false";
        window.__seracReady = true;
        window.__seracLenis?.start();
        ScrollTrigger.refresh();
        window.dispatchEvent(new Event(READY_EVENT));
      };

      /* Lock before first paint so the counter can never be scrolled past. */
      body.dataset.locked = "true";
      window.__seracLenis?.stop();
      window.scrollTo(0, 0);

      const mm = gsap.matchMedia();

      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          still: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { motion } = context.conditions;

          if (!motion) {
            gsap.set(root.current, { autoAlpha: 0, display: "none" });
            release();
            return;
          }

          const counter = { value: 0 };
          const el = countRef.current;

          const tl = gsap.timeline({ paused: true });

          tl.to(counter, {
            value: SUMMIT,
            duration: 2,
            ease: "power2.inOut",
            onUpdate: () => {
              el.textContent = String(Math.round(counter.value)).padStart(
                4,
                "0",
              );
            },
          })
            .to(
              ".preloader-readout",
              { y: -20, opacity: 0, duration: 0.5, ease: "power2.in" },
              ">-0.05",
            )
            /* The overlay parts vertically instead of fading: a crevasse
               opening on the image that was already decoded behind it. */
            .to(
              ".preloader-panel-top",
              { yPercent: -100, duration: 1.05, ease: "expo.inOut" },
              "open",
            )
            .to(
              ".preloader-panel-bottom",
              { yPercent: 100, duration: 1.05, ease: "expo.inOut" },
              "open",
            )
            /* Hand off while the panels are still travelling, so the hero
               lines are already rising through the gap. No dead frame. */
            .add(release, "open+=0.3")
            .set(root.current, { display: "none" });

          /* Nothing animates until the fonts are actually resolved, otherwise
             SplitText measures line boxes against the fallback face. */
          let cancelled = false;
          const fonts = document.fonts
            ? document.fonts.ready
            : Promise.resolve();

          fonts.then(() => {
            if (!cancelled) tl.play();
          });

          return () => {
            cancelled = true;
            tl.kill();
            release();
          };
        },
      );

      return () => {
        mm.revert();
        release();
      };
    },
    { scope: root },
  );

  return (
    <div className="preloader" ref={root} aria-hidden="true">
      <div className="preloader-panel preloader-panel-top" />
      <div className="preloader-panel preloader-panel-bottom" />

      <div className="preloader-readout">
        <div className="preloader-count">
          <span ref={countRef}>0000</span>
          <span>M</span>
        </div>
        <p className="mono preloader-tag">Serac · Himalaya · Est. 2015</p>
      </div>
    </div>
  );
}
