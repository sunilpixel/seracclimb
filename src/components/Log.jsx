"use client";

import { useRef } from "react";
import Image from "next/image";
import {
  gsap,
  useGSAP,
  Draggable,
  Observer,
  ScrollTrigger,
} from "@/lib/gsap";
import { IMAGES, src } from "@/lib/images";

const ENTRIES = [
  { code: "S11-04", place: "Khumbu icefall, 04:10" },
  { code: "S11-09", place: "Camp II, clear night" },
  { code: "S10-22", place: "Lhotse face, spindrift" },
  { code: "S10-31", place: "Above Camp III, last light" },
  { code: "S09-07", place: "Western Cwm, first light" },
  { code: "S09-18", place: "Camp III, flat light" },
  { code: "S08-12", place: "Rotation two, above Camp I" },
  { code: "S08-25", place: "Summit day, turned at 12:40" },
  { code: "S07-02", place: "Approach, Gokyo side" },
];

/* Counter-scale on the photographs, so the drift below never pulls a frame
   edge into view. Half of the extra width has to cover the whole excursion. */
const COVER = 1.16;
const DRIFT = 7;

export default function Log() {
  const root = useRef(null);
  const viewportRef = useRef(null);
  const trackRef = useRef(null);
  const railRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const viewport = viewportRef.current;
        const track = trackRef.current;
        const images = gsap.utils.toArray(".log-card img", track);

        gsap.set(images, { scale: COVER });

        /* quickSetter, not gsap.set: this runs once per image on every frame
           of a throw, and the setter skips the whole property-parsing path. */
        const drifters = images.map((image) =>
          gsap.quickSetter(image, "xPercent"),
        );

        /* Everything is measured, never assumed, so a resize or a font swap
           cannot leave the bounds pointing at the old layout. */
        const limits = () => {
          const cards = track.querySelectorAll(".log-card");
          const step =
            cards.length > 1 ? cards[1].offsetLeft - cards[0].offsetLeft : 1;
          const min = Math.min(0, viewport.clientWidth - track.scrollWidth);
          return { step, min };
        };

        let { step, min } = limits();

        /* Each card's centre is stored with the track's current x taken back
           out of it, so adding x again at any later moment gives the position
           on screen without touching layout a second time. */
        let anchors = [];

        const anchor = () => {
          const x = gsap.getProperty(track, "x");
          anchors = gsap.utils
            .toArray(".log-card", track)
            .map((card) => {
              const box = card.getBoundingClientRect();
              return box.left + box.width / 2 - x;
            });
        };

        anchor();

        const skewTo = gsap.quickTo(track, "skewX", {
          duration: 0.5,
          ease: "power3.out",
        });

        let lastX = gsap.getProperty(track, "x");
        let settle;

        const paintRail = () => {
          const x = gsap.getProperty(track, "x");
          const progress = min === 0 ? 1 : gsap.utils.clamp(0, 1, x / min);

          gsap.set(railRef.current, {
            scaleX: gsap.utils.clamp(0.12, 1, 0.12 + progress * 0.88),
          });

          /* Distance from the middle of the window, -1 to 1. The photograph
             leans against the direction of travel, so the strip has depth in
             it rather than being nine flat pictures moving as one. */
          const width = window.innerWidth;
          for (let i = 0; i < drifters.length; i += 1) {
            const offset = gsap.utils.clamp(
              -1,
              1,
              ((anchors[i] + x) / width - 0.5) * 2,
            );
            drifters[i](-offset * DRIFT);
          }

          /* Frame-to-frame delta rather than Draggable's own velocity, so a
             wheel gesture and a throw both lean the strip the same way. */
          const delta = x - lastX;
          lastX = x;
          skewTo(gsap.utils.clamp(-8, 8, delta * -0.34));

          clearTimeout(settle);
          settle = setTimeout(() => skewTo(0), 150);
        };

        /* bounds has to be a concrete object: Draggable does not accept a
           function here, and silently ends up with a zero-width range that
           pins the track at x=0. Re-applied on refresh instead. */
        const [drag] = Draggable.create(track, {
          type: "x",
          inertia: true,
          edgeResistance: 0.75,
          bounds: { minX: min, maxX: 0 },
          snap: {
            x: (value) => Math.round(value / step) * step,
          },
          onDrag: paintRail,
          onThrowUpdate: paintRail,
          onPress() {
            gsap.killTweensOf(track);
          },
        });

        /* A trackpad or wheel has to drive it too, or the strip is dead to
           anyone who does not think to grab it. */
        const observer = Observer.create({
          target: viewport,
          type: "wheel,touch",
          onChange: (self) => {
            /* A vertical wheel is the common case, so it has to drive the
               strip; a trackpad's horizontal delta wins when it is the
               larger of the two. */
            const delta =
              Math.abs(self.deltaX) > Math.abs(self.deltaY)
                ? self.deltaX
                : self.deltaY;

            /* Subtracted, not added: Observer reports a positive delta when
               scrolling down or right, and the strip has to travel the other
               way for the gesture to feel like it is pushing the photos. */
            const current = gsap.getProperty(track, "x");
            const next = gsap.utils.clamp(min, 0, current - delta * 1.5);
            if (next === current) return;

            /* Only swallow the wheel while the strip still has somewhere to
               go, so the page never feels stuck at either end. */
            if (self.event?.cancelable) self.event.preventDefault();

            gsap.to(track, {
              x: next,
              duration: 0.7,
              ease: "power3.out",
              overwrite: true,
              onUpdate: paintRail,
              onComplete: () => drag.update(),
            });
          },
        });

        /* A drag-only gallery is unreachable by keyboard, so the strip takes
           focus and answers the arrow keys with the same one-card step the
           snap uses. */
        const onKey = (event) => {
          const dir =
            event.key === "ArrowRight" ? -1 : event.key === "ArrowLeft" ? 1 : 0;
          if (!dir) return;
          event.preventDefault();

          const next = gsap.utils.clamp(
            min,
            0,
            Math.round(gsap.getProperty(track, "x") / step) * step + dir * step,
          );

          gsap.to(track, {
            x: next,
            duration: 0.6,
            ease: "power3.out",
            overwrite: true,
            onUpdate: paintRail,
            onComplete: () => drag.update(),
          });
        };

        viewport.addEventListener("keydown", onKey);

        const remeasure = () => {
          ({ step, min } = limits());
          gsap.set(track, {
            x: gsap.utils.clamp(min, 0, gsap.getProperty(track, "x")),
          });
          drag.applyBounds({ minX: min, maxX: 0 });
          anchor();
          paintRail();
        };

        ScrollTrigger.addEventListener("refreshInit", remeasure);
        paintRail();

        /* The strip is off to the right until it is looked at, then it settles
           back. It is the only cue that the whole row is longer than the
           window without printing the word "drag" over the photographs. */
        const settleIn = gsap.from(track, {
          x: () => Math.max(min, -step * 0.55),
          duration: 1.5,
          ease: "alpine",
          onUpdate: paintRail,
          onComplete: () => drag.update(),
          scrollTrigger: { trigger: root.current, start: "top 78%" },
        });

        return () => {
          clearTimeout(settle);
          viewport.removeEventListener("keydown", onKey);
          ScrollTrigger.removeEventListener("refreshInit", remeasure);
          settleIn.scrollTrigger?.kill();
          settleIn.kill();
          observer.kill();
          drag.kill();
        };
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section className="log" ref={root} id="log">
      <div className="rail section-head seam">
        <div>
          <span className="camp mono">
            <span className="camp-id">SUM</span>
            <span className="camp-alt">8849 M</span>
          </span>
          <h2 className="display-md" style={{ marginTop: "0.6rem" }}>
            The log
          </h2>
        </div>
        <p className="mono dim" style={{ maxWidth: "26ch" }}>
          Frames from the last four seasons. Drag it, or use the wheel.
        </p>
      </div>

      <div
        className="log-viewport"
        ref={viewportRef}
        data-cursor="drag"
        tabIndex={0}
        role="group"
        aria-label="Expedition log, horizontally scrollable. Use the left and right arrow keys."
      >
        <div className="log-track" ref={trackRef}>
          {IMAGES.log.map((image, i) => (
            <figure className="log-card" key={image.id}>
              <div className="frame">
                <Image
                  src={src(image.id, 900, 68)}
                  alt={image.alt}
                  fill
                  loading="lazy"
                  draggable={false}
                  sizes="(max-width: 767px) 70vw, 27vw"
                  placeholder="blur"
                  blurDataURL={image.blur}
                />
              </div>
              <figcaption className="mono">
                <span>{ENTRIES[i].code}</span>
                <span>{ENTRIES[i].place}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      <div className="log-rail" aria-hidden="true">
        <span ref={railRef} />
      </div>
    </section>
  );
}
