"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, ScrollTrigger } from "@/lib/gsap";
import { IMAGES, src } from "@/lib/images";

const PEAKS = [
  {
    name: "Everest",
    route: "South col",
    alt: "8849",
    window: "Apr – May",
    places: "6 places",
    note: "Two rotations to Camp III, then a single push from the col. Bottled O₂ from 7900 m.",
  },
  {
    name: "Lhotse",
    route: "West face",
    alt: "8516",
    window: "May",
    places: "6 places",
    note: "Shares the Everest line to Camp III, then the couloir. Narrow, and it does not forgive traffic.",
  },
  {
    name: "Makalu",
    route: "North-west ridge",
    alt: "8485",
    window: "Apr – May",
    places: "4 places",
    note: "The most technical thing we run. Four places because the ridge will not hold six.",
  },
  {
    name: "Cho Oyu",
    route: "North-west ridge",
    alt: "8188",
    window: "Sep – Oct",
    places: "6 places",
    note: "The one we send first-time 8000ers on. Still an 8000er, still a death zone.",
  },
  {
    name: "Manaslu",
    route: "North-east face",
    alt: "8163",
    window: "Sep – Oct",
    places: "6 places",
    note: "Post-monsoon snow load. We read the slope every morning and we have turned back at Camp II.",
  },
  {
    name: "Ama Dablam",
    route: "South-west ridge",
    alt: "6812",
    window: "Oct – Nov",
    places: "6 places",
    note: "Not an 8000er. Steep, exposed, and the best rock and ice we climb all year.",
  },
];

export default function Range() {
  const root = useRef(null);
  const trackRef = useRef(null);
  const counterRef = useRef(null);
  const pinRef = useRef(null);
  const base = useRef(1);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop: "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
          handheld: "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
        },
        (context) => {
          const { desktop, handheld } = context.conditions;
          const cards = gsap.utils.toArray(".range-card");

          /* Below 768px this is an ordinary vertical stack. Pinning a
             horizontal scroll on a phone is a trap, not a feature. */
          if (handheld) {
            cards.forEach((card) => {
              gsap.from(card, {
                autoAlpha: 0,
                y: 42,
                duration: 0.9,
                ease: "power3.out",
                scrollTrigger: { trigger: card, start: "top 84%" },
              });
            });
            return;
          }

          if (!desktop) return;

          const track = trackRef.current;

          /* GSAP owns the whole transform on these images. The counter-scale
             is set once rather than tweened, so the scrubbed parallax and the
             hover scale write to the same matrix without overwriting each
             other every frame. */
          base.current = 1.22;
          gsap.set(".range-card img", { scale: base.current });
          gsap.set(".range-caption", { clipPath: "inset(0 100% 0 0)" });

          /* Every distance is a function so a resize recomputes it rather
             than reusing the width the page happened to load at. */
          const drift = () => track.scrollWidth - window.innerWidth;

          /* The shear is written through quickTo rather than a fresh tween per
             frame, and it shares the transform matrix with the `x` below
             without either overwriting the other. */
          const skewTo = gsap.quickTo(track, "skewX", {
            duration: 0.55,
            ease: "power3.out",
          });

          let settle;

          const slide = gsap.to(track, {
            x: () => -drift(),
            ease: "none",
            scrollTrigger: {
              /* Triggered on the pinned element, not on the section. Using the
                 section pins the frame wherever it happens to sit under the
                 heading, and a 100svh frame anchored 154px down overhangs the
                 fold and clips the bottom line off every card. */
              trigger: pinRef.current,
              pin: pinRef.current,
              scrub: 1,
              start: "top top",
              end: () => "+=" + drift(),
              invalidateOnRefresh: true,
              anticipatePin: 1,
              /* Pin by translating rather than by switching to position:
                 fixed. The geometry is identical either way, but leaving flow
                 makes Chrome's layout-instability API report the pin as a
                 full-viewport shift, and that phantom CLS is real enough to
                 show up in a Lighthouse score. */
              pinType: "transform",
              /* Signed velocity, so flicking back up leans the row the other
                 way. The settle is a timeout rather than a tween on velocity:
                 ScrollTrigger stops reporting once the scroll stops, so
                 nothing else would ever bring the shear home. */
              onUpdate: (self) => {
                skewTo(gsap.utils.clamp(-6, 6, self.getVelocity() / 420));
                clearTimeout(settle);
                settle = setTimeout(() => skewTo(0), 140);
              },
            },
          });

          cards.forEach((card, i) => {
            const image = card.querySelector("img");
            const frame = card.querySelector(".frame");

            /* containerAnimation maps this trigger onto the horizontal
               tween instead of the page scroll. */
            gsap.fromTo(
              image,
              { xPercent: -8 },
              {
                xPercent: 8,
                ease: "none",
                scrollTrigger: {
                  trigger: card,
                  containerAnimation: slide,
                  start: "left right",
                  end: "right left",
                  scrub: true,
                  invalidateOnRefresh: true,
                },
              },
            );

            /* Each frame turns through the centre of the screen and falls
               away in z at both edges, so the row reads as a carousel with
               depth rather than a strip sliding past. The perspective lives
               on the card in CSS, so every frame turns about its own centre
               instead of about a vanishing point that travels with the track.

               Only the frame rotates. The caption under it stays flat, which
               is what keeps the type readable at the edges of the sweep. */
            gsap
              .timeline({
                scrollTrigger: {
                  trigger: card,
                  containerAnimation: slide,
                  start: "left right",
                  end: "right left",
                  scrub: true,
                  invalidateOnRefresh: true,
                },
              })
              .fromTo(
                frame,
                { rotationY: 16, z: -190 },
                { rotationY: 0, z: 0, ease: "sine.out", duration: 0.5 },
              )
              .to(frame, {
                rotationY: -16,
                z: -190,
                ease: "sine.in",
                duration: 0.5,
              });

            ScrollTrigger.create({
              trigger: card,
              containerAnimation: slide,
              start: "left center",
              end: "right center",
              onToggle: (self) => {
                if (!self.isActive) return;
                counterRef.current.textContent = String(i + 1).padStart(2, "0");
              },
            });
          });

          return () => {
            base.current = 1;
            clearTimeout(settle);
            slide.scrollTrigger?.kill();
          };
        },
      );

      return () => mm.revert();
    },
    { scope: root },
  );

  /* Hover is a plain pointer handler rather than CSS, so the wipe and the
     scale share one easing and one owner. */
  const hover = (event, entering) => {
    if (base.current === 1) return;
    const card = event.currentTarget;
    gsap.to(card.querySelector("img"), {
      scale: entering ? base.current * 1.06 : base.current,
      duration: 0.6,
      ease: "power3.out",
      overwrite: "auto",
    });
    gsap.to(card.querySelector(".range-caption"), {
      clipPath: entering ? "inset(0 0% 0 0)" : "inset(0 100% 0 0)",
      duration: 0.6,
      ease: "power3.out",
      overwrite: "auto",
    });
  };

  return (
    <section className="range" ref={root} id="range">
      <div className="rail section-head seam">
        <div>
          <span className="camp mono">
            <span className="camp-id">C2</span>
            <span className="camp-alt">6400 M</span>
          </span>
          <h2 className="display-md" style={{ marginTop: "0.6rem" }}>
            The range
          </h2>
        </div>
        <p className="mono dim" style={{ maxWidth: "26ch" }}>
          Six departures. Thirty-four places a year, and we have never sold the
          last one to fill a season.
        </p>
      </div>

      <div className="range-pin" ref={pinRef}>
        <div className="range-topbar mono">
          <span className="dim">Departures 2026 · applications close 60 days out</span>
          <span className="range-counter" aria-hidden="true">
            <b ref={counterRef}>01</b>
            <span>/ 06</span>
          </span>
        </div>

        <div className="range-track" ref={trackRef}>
          {PEAKS.map((peak, i) => (
            <article
              className="range-card"
              key={peak.name}
              onPointerEnter={(e) => hover(e, true)}
              onPointerLeave={(e) => hover(e, false)}
            >
              <div className="frame">
                <Image
                  src={src(IMAGES.range[i].id, 900, 68)}
                  alt={IMAGES.range[i].alt}
                  fill
                  loading="lazy"
                  sizes="(max-width: 767px) 92vw, 30vw"
                  placeholder="blur"
                  blurDataURL={IMAGES.range[i].blur}
                  style={{ objectPosition: "center 34%" }}
                />
                <p className="mono range-caption">{peak.note}</p>
              </div>

              <div className="range-card-head mono">
                <span className="range-card-title display-sm">{peak.name}</span>
                <span>{peak.alt} m</span>
              </div>

              <div className="range-card-head mono">
                <span>{peak.route}</span>
                <span>{peak.window}</span>
              </div>

              <span className="mono hot">{peak.places}</span>
            </article>
          ))}
        </div>

      </div>
    </section>
  );
}
