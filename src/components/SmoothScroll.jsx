"use client";

import { useRef } from "react";
import Lenis from "lenis";
import { gsap, useGSAP, ScrollTrigger } from "@/lib/gsap";

/* Lenis runs off the GSAP ticker, never its own RAF loop. Two loops means two
   clocks, and ScrollTrigger ends up reading a frame-old scroll position. */
export default function SmoothScroll({ children }) {
  const wrapper = useRef(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();

    /* Reduced motion is a matchMedia condition, not an if-check, so Lenis is
       torn down automatically if the user flips the OS setting mid-session. */
    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const lenis = new Lenis({
        duration: 1.05,
        easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
        smoothWheel: true,
        syncTouch: false,
      });

      lenis.on("scroll", ScrollTrigger.update);

      const raf = (time) => lenis.raf(time * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);

      /* Anchor links need to go through Lenis rather than native scrolling,
         otherwise the two disagree about where the page actually is. */
      window.__seracLenis = lenis;

      return () => {
        gsap.ticker.remove(raf);
        gsap.ticker.lagSmoothing(500, 33);
        delete window.__seracLenis;
        lenis.destroy();
      };
    });

    /* Pinned sections compute their height from the layout at trigger-creation
       time. If a font swaps or a hero image lands after that, every pin start
       is wrong on reload. Refresh once both have actually resolved. */
    const refresh = () => ScrollTrigger.refresh();

    const fonts = document.fonts
      ? document.fonts.ready
      : Promise.resolve();

    const media = Promise.all(
      Array.from(document.querySelectorAll("img"))
        .filter((img) => !img.complete && img.loading !== "lazy")
        .map(
          (img) =>
            new Promise((resolve) => {
              img.addEventListener("load", resolve, { once: true });
              img.addEventListener("error", resolve, { once: true });
            }),
        ),
    );

    Promise.all([fonts, media]).then(refresh);
    window.addEventListener("serac:ready", refresh);

    return () => {
      window.removeEventListener("serac:ready", refresh);
      mm.revert();
    };
  }, []);

  return <div ref={wrapper}>{children}</div>;
}
