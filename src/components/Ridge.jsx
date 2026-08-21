"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, SplitText, pointerParallax } from "@/lib/gsap";
import { IMAGES, src } from "@/lib/images";

/* Travel is split symmetrically around the neutral position, so the layers
   are aligned when the section is centred and separate in both directions.
   Each image is counter-scaled past (1 + travel/100) so no frame edge can
   ever appear: half the extra height has to cover the whole excursion.

   `lean` is the pointer response in pixels at the edge of the window. It is
   applied to the layer, never to the image, so it cannot collide with the
   scrubbed transform the image already carries. */
const LAYERS = [
  { key: "sky", travel: 3, scale: 1.1, index: 0, lean: 8 },
  { key: "mid", travel: 7, scale: 1.2, index: 1, lean: 17 },
  { key: "fore", travel: 13, scale: 1.34, index: 2, lean: 30 },
];

export default function Ridge() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        /* Split first: the scrub below drives .ridge-title itself, and the
           reveal drives the line boxes inside it, so the two never write to
           the same element. */
        const split = SplitText.create(
          root.current.querySelector(".ridge-title"),
          { type: "lines", mask: "lines" },
        );

        gsap.from(split.lines, {
          yPercent: 118,
          duration: 1.3,
          stagger: 0.09,
          ease: "expo.out",
          scrollTrigger: { trigger: root.current, start: "top 56%" },
        });

        /* One timeline for the whole section rather than three triggers
           racing each other over the same scroll range. */
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: root.current,
            start: "top bottom",
            end: "bottom top",
            scrub: true,
            invalidateOnRefresh: true,
          },
        });

        LAYERS.forEach((layer) => {
          const image = root.current.querySelector(`.ridge-${layer.key} img`);
          gsap.set(image, { scale: layer.scale });
          tl.fromTo(
            image,
            { yPercent: -layer.travel },
            { yPercent: layer.travel, ease: "none", duration: 1 },
            0,
          );
        });

        /* The headline sinks as you scroll, so it settles further into the
           foreground rock rather than climbing clear of it. */
        tl.fromTo(
          ".ridge-title",
          { yPercent: -7 },
          { yPercent: 6, ease: "none", duration: 1 },
          0,
        );

        /* A slow lateral drift on the middle band only. It is far too small to
           notice as movement and just enough that the stage never looks like
           three photographs sitting perfectly still. */
        const breathe = gsap.to(root.current.querySelector(".ridge-mid img"), {
          xPercent: 2.4,
          duration: 19,
          ease: "sine.inOut",
          repeat: -1,
          yoyo: true,
        });

        return () => {
          breathe.kill();
          tl.scrollTrigger?.kill();
          tl.kill();
          split.revert();
        };
      });

      /* Parallax off the pointer needs a pointer to be parallax to. On a touch
         screen this condition never matches and nothing is registered. */
      mm.add(
        "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",
        () => {
          const targets = LAYERS.map((layer) => [
            root.current.querySelector(`.ridge-${layer.key}`),
            layer.lean,
          ]);

          /* Negative, so the headline moves against the rock and the gap
             between them opens and closes as the pointer crosses. */
          targets.push([root.current.querySelector(".ridge-title"), -13]);

          return pointerParallax(targets, { duration: 1.1 });
        },
      );

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section className="ridge" ref={root} aria-labelledby="ridge-title">
      <div className="ridge-stage">
        {LAYERS.map((layer) => (
          <div className={`ridge-layer ridge-${layer.key} frame`} key={layer.key}>
            <Image
              src={src(IMAGES.ridge[layer.index].id, 2000, 70)}
              alt={IMAGES.ridge[layer.index].alt}
              fill
              loading="lazy"
              sizes="100vw"
              placeholder="blur"
              blurDataURL={IMAGES.ridge[layer.index].blur}
            />
          </div>
        ))}

        <h2 className="display ridge-title" id="ridge-title">
          Nobody
          <br />
          acclimatises
          <br />
          to 8000 m
        </h2>

        <div className="ridge-foot mono">
          <span className="camp">
            <span className="camp-id">C4</span>
            <span className="camp-alt">7950 M</span>
          </span>
          <span className="dim" style={{ textAlign: "right" }}>
            Above this line the body consumes itself.
            <br />
            You are on a clock, and the clock does not stop.
          </span>
        </div>
      </div>
    </section>
  );
}
