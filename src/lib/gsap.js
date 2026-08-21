"use client";

/* Single registration point. Every component imports GSAP from here so plugins
   are registered exactly once, in one place, before any tween is built.

   InertiaPlugin has no direct reference in any component: it is what makes
   Draggable's `inertia: true` work in Log.jsx, so it has to be registered
   here or the throw silently does nothing. */

import { gsap } from "gsap";
import { useGSAP } from "@gsap/react";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { Observer } from "gsap/Observer";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { MotionPathPlugin } from "gsap/MotionPathPlugin";
import { Flip } from "gsap/Flip";
import { CustomEase } from "gsap/CustomEase";

gsap.registerPlugin(
  useGSAP,
  ScrollTrigger,
  SplitText,
  Draggable,
  InertiaPlugin,
  Observer,
  DrawSVGPlugin,
  MotionPathPlugin,
  Flip,
  CustomEase,
);

/* Sub-pixel transforms cost more than they are worth on a mid-range Android. */
gsap.config({ force3D: true });

/* One curve for anything that has to feel like it was let go of rather than
   driven: fast off the mark, a long tail, no overshoot. Registered once so a
   tween in any section can name it instead of re-declaring the numbers. */
CustomEase.create("alpine", "0.16, 1, 0.3, 1");

export const READY_EVENT = "serac:ready";

/* Sections wait for the preloader instead of firing on mount. If the preloader
   has already finished (fast nav, reduced motion), resolve on the next tick. */
export function onReady(callback) {
  if (typeof window === "undefined") return () => {};

  if (window.__seracReady) {
    const id = requestAnimationFrame(callback);
    return () => cancelAnimationFrame(id);
  }

  window.addEventListener(READY_EVENT, callback, { once: true });
  return () => window.removeEventListener(READY_EVENT, callback);
}

/* Pointer parallax is wanted in four places and is fiddly in all of them: the
   listener has to be passive, it has to be released on the way out, and every
   layer needs its own quickTo pair or two layers end up fighting over `x`.

   `layers` is [element, strength] pairs. Strength is in pixels at the edge of
   the viewport, and is signed, so a negative value moves a layer against the
   pointer. Returns a teardown. */
export function pointerParallax(layers, options = {}) {
  const { duration = 0.9, ease = "power3.out" } = options;

  const drivers = layers.map(([element, strength]) => ({
    strength,
    x: gsap.quickTo(element, "x", { duration, ease }),
    y: gsap.quickTo(element, "y", { duration, ease }),
  }));

  const onMove = (event) => {
    /* Normalised to -0.5…0.5 so the strength argument is a real pixel figure
       at the edge of the window rather than an arbitrary multiplier. */
    const nx = event.clientX / window.innerWidth - 0.5;
    const ny = event.clientY / window.innerHeight - 0.5;

    drivers.forEach((driver) => {
      driver.x(nx * driver.strength * 2);
      driver.y(ny * driver.strength * 2);
    });
  };

  const onLeave = () => drivers.forEach((driver) => (driver.x(0), driver.y(0)));

  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerleave", onLeave);

  return () => {
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerleave", onLeave);
    onLeave();
  };
}

export {
  gsap,
  useGSAP,
  ScrollTrigger,
  SplitText,
  Draggable,
  InertiaPlugin,
  Observer,
  DrawSVGPlugin,
  MotionPathPlugin,
  Flip,
  CustomEase,
};
