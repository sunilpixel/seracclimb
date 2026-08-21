"use client";

import { useRef } from "react";
import { gsap, useGSAP, ScrollTrigger } from "@/lib/gsap";

/* A real ascent is not linear. You gain height fast on the approach and then
   grind: the last 900 m of Everest takes as long as the first 5000. Scroll
   progress maps through this profile, so the readout behaves like an
   altimeter rather than a percentage counter — and Camp IV, where the death
   zone starts, lands exactly on the 0.72 threshold the accent colour uses. */
const PROFILE = [
  [0.0, 0, "Approach"],
  [0.1, 2800, "Approach"],
  [0.22, 4300, "Trek"],
  [0.34, 5364, "Base camp"],
  [0.46, 6065, "Camp I"],
  [0.56, 6400, "Camp II"],
  [0.64, 7200, "Camp III"],
  [0.72, 7950, "Camp IV"],
  [0.86, 8400, "The balcony"],
  [1.0, 8849, "Summit"],
];

const DEATH_ZONE = 0.72;

function readProfile(t) {
  for (let i = 1; i < PROFILE.length; i += 1) {
    const [p1, m1, label] = PROFILE[i];
    if (t <= p1 || i === PROFILE.length - 1) {
      const [p0, m0] = PROFILE[i - 1];
      const span = p1 - p0 || 1;
      const local = Math.min(1, Math.max(0, (t - p0) / span));
      return { metres: m0 + (m1 - m0) * local, label };
    }
  }
  return { metres: 0, label: "Approach" };
}

export default function AltitudeSystem() {
  const root = useRef(null);
  const valueRef = useRef(null);
  const zoneRef = useRef(null);

  useGSAP(
    () => {
      const html = document.documentElement;
      const valueEl = valueRef.current;
      const zoneEl = zoneRef.current;

      let target = 0;
      let current = 0;
      let printed = -1;
      let zone = "";
      let inDeathZone = null;

      /* Direct DOM writes only. This runs on every scroll frame — a setState
         here would re-render the whole tree sixty times a second. */
      const paint = (t) => {
        html.style.setProperty("--alt", t.toFixed(4));

        const past = t >= DEATH_ZONE;
        if (past !== inDeathZone) {
          inDeathZone = past;
          html.dataset.zone = past ? "death" : "alpine";
        }

        const { metres, label } = readProfile(t);
        const rounded = Math.round(metres);

        if (rounded !== printed) {
          printed = rounded;
          valueEl.textContent = String(rounded).padStart(4, "0");
        }

        if (label !== zone) {
          zone = label;
          zoneEl.textContent = label;
        }
      };

      const mm = gsap.matchMedia();

      mm.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          still: "(prefers-reduced-motion: reduce)",
        },
        (context) => {
          const { motion } = context.conditions;

          const trigger = ScrollTrigger.create({
            trigger: document.body,
            start: 0,
            end: "max",
            invalidateOnRefresh: true,
            onUpdate: (self) => {
              target = self.progress;
              if (!motion) paint(target);
            },
            onRefresh: (self) => {
              target = self.progress;
              paint(target);
            },
          });

          if (!motion) {
            paint(target);
            return () => trigger.kill();
          }

          /* A touch of lag so the digits settle like a real instrument
             instead of snapping to the scroll position. */
          const tick = () => {
            const delta = target - current;
            if (Math.abs(delta) < 0.00008) {
              if (current === target) return;
              current = target;
            } else {
              current += delta * 0.16;
            }
            paint(current);
          };

          gsap.ticker.add(tick);
          paint(0);

          return () => {
            gsap.ticker.remove(tick);
            trigger.kill();
          };
        },
      );

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <div className="readout" ref={root} aria-hidden="true">
      <div className="readout-scale">
        <span className="readout-tick" style={{ bottom: "34%" }} />
        <span className="readout-tick" style={{ bottom: "56%" }} />
        <span className="readout-tick" style={{ bottom: "72%" }} />
        <span className="readout-fill" />
      </div>

      <div className="readout-stack">
        <span className="mono readout-zone" ref={zoneRef}>
          Approach
        </span>
        <span className="readout-value">
          <span ref={valueRef}>0000</span>
          <span className="readout-unit">M</span>
        </span>
      </div>
    </div>
  );
}
