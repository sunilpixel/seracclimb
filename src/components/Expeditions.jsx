"use client";

import { useRef } from "react";
import Image from "next/image";
import { gsap, useGSAP, SplitText } from "@/lib/gsap";
import { IMAGES, src } from "@/lib/images";

const STAGES = [
  {
    tag: "Stage 01",
    title: "Acclimatisation",
    body: "Three rotations before anyone goes high. Base camp to Camp I, Camp I to Camp II, then a night at Camp III without oxygen. If your saturation is still under 80 per cent on the third rotation, you are done for the season and we will tell you so at base camp, not at the col.",
    meta: ["21 days", "3 rotations", "No summit talk"],
  },
  {
    tag: "Stage 02",
    title: "The icefall",
    body: "We cross at 02:00 while the ice is still locked up, and we do not stop inside it. Ladders are checked by our own team the afternoon before, not taken on trust. Six climbers, spaced, one on a ladder at a time.",
    meta: ["02:00 start", "Checked daily", "No queuing"],
  },
  {
    tag: "Stage 03",
    title: "The summit window",
    body: "We want two consecutive days under 30 km/h at 8000 metres, and we would rather burn a window than share one. When four hundred people are on the fixed line, the mountain is not the problem.",
    meta: ["< 30 km/h", "2 clear days", "6 on the rope"],
  },
  {
    tag: "Stage 04",
    title: "Turnaround",
    body: "13:00. It is written into the permit briefing, it is written into your contract, and it has been called four times in eleven seasons. Two of those were within ninety minutes of the summit. Everyone came down.",
    meta: ["13:00 hard", "Called 4 times", "11 seasons"],
  },
];

export default function Expeditions() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const cards = gsap.utils.toArray(".ascent-card");
        const splits = [];

        cards.forEach((card, i) => {
          const image = card.querySelector("img");
          const heading = card.querySelector(".ascent-title");
          const copy = card.querySelector(".ascent-body p");
          const meta = card.querySelectorAll(".ascent-meta span");

          /* The frame is a fixed window and the photograph drifts inside it.
             The counter-scale has to cover the whole excursion, not half of
             it, or a frame edge shows at one end of the travel. */
          gsap.set(image, { scale: 1.18 });

          gsap.fromTo(
            image,
            { yPercent: -7 },
            {
              yPercent: 7,
              ease: "none",
              scrollTrigger: {
                trigger: card,
                start: "top bottom",
                end: "bottom top",
                scrub: true,
                invalidateOnRefresh: true,
              },
            },
          );

          const split = SplitText.create(heading, {
            type: "lines",
            mask: "lines",
          });
          splits.push(split);

          gsap.from(split.lines, {
            yPercent: 115,
            duration: 1.05,
            stagger: 0.08,
            ease: "expo.out",
            scrollTrigger: { trigger: card, start: "top 76%" },
          });

          gsap.from([copy, ...meta], {
            autoAlpha: 0,
            y: 22,
            duration: 0.8,
            stagger: 0.06,
            ease: "alpine",
            scrollTrigger: { trigger: card, start: "top 72%" },
          });

          /* Each card is driven by the arrival of the one after it: as the next
             card travels from the bottom of the viewport up to the sticky line,
             the one underneath settles back into the stack. */
          const next = cards[i + 1];
          if (!next) return;

          const recede = gsap.timeline({
            scrollTrigger: {
              trigger: next,
              start: "top bottom",
              end: "top 12%",
              scrub: true,
              invalidateOnRefresh: true,
            },
          });

          recede
            .to(card, { scale: 0.94, rotate: -1.2, ease: "none" }, 0)
            /* The card itself never loses opacity, and the dimming is done by
               a scrim inside it. A translucent card in a stack shows the two
               cards underneath straight through its own headline, which is
               ghosting rather than depth. A scrim also costs less than a blur
               filter, which would keep four sticky cards on their own
               composited layer and resample their type at rest. */
            .fromTo(
              card.querySelector(".ascent-haze"),
              { opacity: 0 },
              { opacity: 1, ease: "none" },
              0,
            );
        });

        return () => splits.forEach((split) => split.revert());
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section className="ascent rail" ref={root} id="ascent">
      <div className="section-head seam">
        <div>
          <span className="camp mono">
            <span className="camp-id">C3</span>
            <span className="camp-alt">7200 M</span>
          </span>
          <h2 className="display-md" style={{ marginTop: "0.6rem" }}>
            The ascent
          </h2>
        </div>
        <p className="mono dim" style={{ maxWidth: "26ch" }}>
          How a season actually runs, in the order it happens.
        </p>
      </div>

      <div className="ascent-stack">
        {STAGES.map((stage, i) => (
          <article className="ascent-card" key={stage.title}>
            <div className="frame">
              <Image
                src={src(IMAGES.ascent[i].id, 1200, 68)}
                alt={IMAGES.ascent[i].alt}
                fill
                loading="lazy"
                sizes="(max-width: 859px) 100vw, 50vw"
                placeholder="blur"
                blurDataURL={IMAGES.ascent[i].blur}
              />
            </div>

            <div className="ascent-body">
              <div style={{ display: "grid", gap: "1.1rem" }}>
                <span className="mono eyebrow">{stage.tag}</span>
                <h3 className="display-md ascent-title">{stage.title}</h3>
                <p>{stage.body}</p>
              </div>

              <div className="ascent-meta mono">
                {stage.meta.map((m) => (
                  <span key={m}>{m}</span>
                ))}
              </div>
            </div>

            <span className="ascent-haze" aria-hidden="true" />
          </article>
        ))}
      </div>
    </section>
  );
}
