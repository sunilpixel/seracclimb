"use client";

import { useRef } from "react";
import { gsap, useGSAP, SplitText } from "@/lib/gsap";

const RADIUS = 120;
const STRENGTH = 0.3;

export default function Outro() {
  const root = useRef(null);
  const titleRef = useRef(null);
  const buttonRef = useRef(null);
  const clockRef = useRef(null);

  useGSAP(
    () => {
      /* The clock is content, not decoration, so it runs regardless of the
         motion preference. textContent only — never state at 1 Hz. */
      const format = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Asia/Kathmandu",
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      });

      const tick = () => {
        if (clockRef.current) clockRef.current.textContent = format.format(new Date());
      };

      tick();
      const clock = setInterval(tick, 1000);

      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const split = SplitText.create(titleRef.current, {
          type: "lines",
          mask: "lines",
        });

        gsap.from(split.lines, {
          yPercent: 115,
          duration: 1.25,
          stagger: 0.1,
          ease: "expo.out",
          scrollTrigger: { trigger: titleRef.current, start: "top 82%" },
        });

        return () => split.revert();
      });

      /* Magnetism needs a fine pointer as well as motion: on a touch screen
         there is no hover to be magnetic towards. */
      mm.add(
        "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)",
        () => {
          const button = buttonRef.current;
          /* Measured from the wrapper, which never moves. Measuring the
             button itself would feed its own displacement back into the next
             distance calculation. */
          const anchor = button.parentElement;
          const xTo = gsap.quickTo(button, "x", {
            duration: 0.55,
            ease: "power3.out",
          });
          const yTo = gsap.quickTo(button, "y", {
            duration: 0.55,
            ease: "power3.out",
          });

          let engaged = false;

          const onMove = (event) => {
            const box = anchor.getBoundingClientRect();
            const dx = event.clientX - (box.left + box.width / 2);
            const dy = event.clientY - (box.top + box.height / 2);

            if (Math.hypot(dx, dy) < RADIUS) {
              engaged = true;
              xTo(dx * STRENGTH);
              yTo(dy * STRENGTH);
            } else if (engaged) {
              /* Released through the same quickTo pair rather than a fresh
                 tween, so the two can never write to x at the same time. */
              engaged = false;
              xTo(0);
              yTo(0);
            }
          };

          /* The label is two identical lines in a one-line window. Hovering
             rolls the pair up by exactly one line, so the word leaves and the
             same word arrives — the movement reads as a mechanism engaging
             rather than as a caption changing. */
          const roll = button.querySelector(".btn-roll");
          const rollTo = (to) =>
            gsap.to(roll, {
              yPercent: to,
              duration: 0.55,
              ease: "alpine",
              overwrite: "auto",
            });

          const enter = () => rollTo(-50);
          const leave = () => rollTo(0);

          button.addEventListener("pointerenter", enter);
          button.addEventListener("pointerleave", leave);
          button.addEventListener("focus", enter);
          button.addEventListener("blur", leave);

          window.addEventListener("pointermove", onMove, { passive: true });

          return () => {
            button.removeEventListener("pointerenter", enter);
            button.removeEventListener("pointerleave", leave);
            button.removeEventListener("focus", enter);
            button.removeEventListener("blur", leave);
            window.removeEventListener("pointermove", onMove);
          };
        },
      );

      return () => {
        clearInterval(clock);
        mm.revert();
      };
    },
    { scope: root },
  );

  return (
    <section className="outro rail" ref={root} id="apply">
      <div>
        <span className="camp mono">
          <span className="camp-id">SUM</span>
          <span className="camp-alt">8849 M</span>
        </span>

        <h2 className="display outro-title" ref={titleRef} style={{ marginTop: "1.2rem" }}>
          Applications close sixty days out
        </h2>

        <div className="outro-action">
          <span className="magnet">
            <button className="btn" type="button" ref={buttonRef}>
              <span className="btn-label">
                <span className="btn-roll">
                  <span>Request the briefing</span>
                  <span aria-hidden="true">Request the briefing</span>
                </span>
              </span>
            </button>
          </span>

          <p className="mono dim" style={{ maxWidth: "30ch" }}>
            Every application is read by the lead guide. Expect a reply in about
            a week, and expect it to be direct.
          </p>
        </div>
      </div>

      <div>
        <footer className="site-footer mono">
          <span className="wordmark">Serac</span>

          <span className="footer-clock">
            Kathmandu
            <b ref={clockRef}>--:--:--</b>
          </span>

          <span className="dim">
            Nepal · Tibet · Karakoram
            <br />
            Six expeditions a year
          </span>
        </footer>

        <div className="footer-spacer" aria-hidden="true" />
      </div>
    </section>
  );
}
