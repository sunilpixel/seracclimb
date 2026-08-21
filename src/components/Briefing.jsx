"use client";

import { useRef } from "react";
import { gsap, useGSAP, SplitText } from "@/lib/gsap";

const COPY =
  "We run six expeditions a year. Each one takes six climbers, one lead guide and two Sherpa, on a single rope team. We do not run beginner trips, and we do not add a seventh climber because someone offered more. If the summit window closes we go down. In eleven seasons that has happened four times.";

/* Three words carry the whole argument. They come up hot and stay hot while
   the rest of the paragraph resolves around them. */
const HOT = new Set(["seventh", "down", "four"]);

export default function Briefing() {
  const root = useRef(null);
  const copyRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const split = SplitText.create(copyRef.current, {
          type: "words",
          wordsClass: "briefing-word",
        });

        const cool = [];
        split.words.forEach((word) => {
          const token = word.textContent.replace(/[^a-z]/gi, "").toLowerCase();
          if (HOT.has(token)) word.classList.add("hot");
          else cool.push(word);
        });

        gsap.set(cool, { opacity: 0.12 });

        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: root.current,
            start: "top 74%",
            end: "bottom 68%",
            scrub: 0.6,
            invalidateOnRefresh: true,
          },
        });

        tl.to(cool, { opacity: 1, stagger: 0.4, ease: "none" }, 0);

        /* Measured off the stagger rather than guessed at, so the gauge in the
           margin fills at exactly the rate the paragraph resolves and lands on
           the last word rather than near it. */
        tl.fromTo(
          ".briefing-gauge span",
          { scaleY: 0 },
          { scaleY: 1, ease: "none", duration: tl.duration() },
          0,
        );

        return () => {
          tl.scrollTrigger?.kill();
          tl.kill();
          split.revert();
        };
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section className="briefing rail" ref={root} id="briefing">
      <div className="briefing-grid">
        <div className="briefing-aside">
          <span className="camp mono">
            <span className="camp-id">C1</span>
            <span className="camp-alt">6065 M</span>
          </span>
          <span className="mono eyebrow">Briefing</span>
          <p className="mono dim" style={{ letterSpacing: "0.14em" }}>
            Issued to applicants
            <br />
            before deposit
          </p>
          <span className="briefing-gauge" aria-hidden="true">
            <span />
          </span>
        </div>

        <p className="briefing-body" ref={copyRef}>
          {COPY}
        </p>
      </div>
    </section>
  );
}
