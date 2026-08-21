"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, SplitText, onReady, pointerParallax } from "@/lib/gsap";
import { IMAGES, src } from "@/lib/images";

/* The rectangle the full-bleed frame closes into, as clip-path insets.
   Kept here so the outline element and the clip can never drift apart. */
const PLATE = {
  desktop: { top: 17, right: 23, bottom: 23, left: 23 },
  mobile: { top: 22, right: 8, bottom: 28, left: 8 },
};

const insetOf = (p) =>
  `inset(${p.top}% ${p.right}% ${p.bottom}% ${p.left}%)`;

export default function Hero() {
  const root = useRef(null);
  const imageRef = useRef(null);
  const titleRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          wide: "(min-width: 768px)",
        },
        (context) => {
          const { motion, wide } = context.conditions;
          if (!motion) return;

          const plate = wide ? PLATE.desktop : PLATE.mobile;

          /* The outline and the clip read the same numbers, so they cannot
             drift apart across breakpoints. */
          const stage = root.current;
          stage.style.setProperty("--plate-t", `${plate.top}%`);
          stage.style.setProperty("--plate-r", `${plate.right}%`);
          stage.style.setProperty("--plate-b", `${plate.bottom}%`);
          stage.style.setProperty("--plate-l", `${plate.left}%`);

          /* mask: "lines" gives every line its own overflow-hidden parent, so
             the inner span can be driven from fully below its own box. */
          const split = SplitText.create(titleRef.current, {
            type: "lines",
            mask: "lines",
            linesClass: "hero-line",
          });

          gsap.set(split.lines, { yPercent: 112 });
          gsap.set(".hero-meta, .hero-scrollcue", { autoAlpha: 0, y: 18 });
          /* Scaling about the bottom edge, not the centre. The exit drifts the
             image downward, so all of the counter-scale headroom is needed at
             the top — a bottom origin puts it there, and it keeps the ridge
             and the climber inside the plate instead of zooming past them
             into empty sky. */
          gsap.set(imageRef.current, {
            scale: 1.3,
            transformOrigin: "50% 100%",
          });

          const intro = gsap.timeline({ paused: true });

          intro
            .to(imageRef.current, {
              scale: 1,
              duration: 1.8,
              ease: "power2.out",
            })
            .to(
              split.lines,
              {
                yPercent: 0,
                duration: 1.35,
                stagger: 0.11,
                ease: "expo.out",
              },
              0,
            )
            .to(
              ".hero-meta, .hero-scrollcue",
              {
                autoAlpha: 1,
                y: 0,
                duration: 0.9,
                stagger: 0.08,
                ease: "power3.out",
              },
              0.55,
            );

          const off = onReady(() => intro.play());

          /* One timeline for the exit: the headline and the image leave at
             different rates, and the frame closes into the plate. */
          const exit = gsap.timeline({
            scrollTrigger: {
              trigger: root.current,
              start: "top top",
              end: "bottom bottom",
              scrub: true,
              invalidateOnRefresh: true,
            },
          });

          exit
            .to(
              titleRef.current,
              { yPercent: -14, ease: "none", duration: 1 },
              0,
            )
            .to(
              ".hero-copy",
              { autoAlpha: 0, ease: "none", duration: 0.42 },
              0.16,
            )
            /* With a bottom origin the whole (scale - 1) goes to the top, so
               covering an 18% downward drift only needs 1.18. 1.24 keeps a
               margin at every point of the scrub, not just at the end. */
            .to(
              imageRef.current,
              { yPercent: 18, scale: 1.24, ease: "none", duration: 1 },
              0,
            )
            .fromTo(
              ".hero-media",
              { clipPath: "inset(0% 0% 0% 0%)" },
              { clipPath: insetOf(plate), ease: "power2.inOut", duration: 0.7 },
              0.3,
            )
            .fromTo(
              ".hero-plate",
              { opacity: 0 },
              { opacity: 1, ease: "none", duration: 0.3 },
              0.66,
            );

          return () => {
            off();
            intro.kill();
            exit.kill();
            split.revert();
          };
        },
      );

      /* The scrub above owns yPercent and scale on the image; this owns x and
         y. Two properties, two owners, one matrix — so the frame can lean
         with the pointer while it is still being driven by the scroll. */
      mm.add(
        "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",
        () => {
          const stage = root.current;

          return pointerParallax(
            [
              [imageRef.current, 18],
              /* Negative: the headline holds against the photograph rather
                 than travelling with it, which is what separates them. */
              [titleRef.current, -10],
              [stage.querySelector(".hero-meta"), -5],
            ],
            { duration: 1.2 },
          );
        },
      );

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section className="hero" ref={root} id="top">
      <div className="hero-stage">
        <div className="frame hero-media">
          <Image
            ref={imageRef}
            src={src(IMAGES.hero.id, 2400, 74)}
            alt={IMAGES.hero.alt}
            fill
            priority
            fetchPriority="high"
            sizes="100vw"
            placeholder="blur"
            blurDataURL={IMAGES.hero.blur}
            style={{ objectPosition: "center 42%" }}
          />
        </div>

        <div className="hero-plate" aria-hidden="true" />

        <div className="hero-copy rail">
          <h1 className="display hero-title" ref={titleRef}>
            Six climbers
            <br />
            one rope team
            <br />
            no exceptions
          </h1>

          <div className="hero-meta mono">
            <span className="hero-meta-item">
              Position
              <b>27.9881° N 86.9250° E</b>
            </span>
            <span className="hero-meta-item">
              Season
              <b>Apr – May 2026</b>
            </span>
            <span className="hero-meta-item">
              Rope team
              <b>6 climbers · 1 guide · 2 Sherpa</b>
            </span>
          </div>
        </div>

        <p className="mono hero-scrollcue" aria-hidden="true">
          Scroll to ascend
        </p>
      </div>
    </section>
  );
}
