"use client";

import { useRef } from "react";
import { gsap, useGSAP, ScrollTrigger } from "@/lib/gsap";

/* Deliberately not four big stat tiles. This is the season record as it would
   appear in a permit file: ruled rows, labels left, tabular figures right. */
const ROWS = [
  { label: "Metres climbed, all seasons", value: 412600, unit: "m" },
  { label: "Summit rate across the 8000ers", value: 68, unit: "%" },
  { label: "Climbers per guide, maximum", value: 3, unit: ": 1" },
  { label: "Seasons run without a client fatality", value: 11, unit: "yr" },
  { label: "Expeditions turned back below the summit", value: 4, unit: "" },
];

/* Grouped by hand rather than through Intl: the same string has to come out of
   the server and the browser, and a thin space is the separator a survey sheet
   would use anyway. */
const format = (value) =>
  String(value).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/* Two full passes of 0-9 and then the digit it lands on. Rolling through
   twenty cells is what makes it read as a mechanical counter spinning up
   rather than a number fading in. */
const PASSES = 2;
const CELLS = PASSES * 10 + 1;
const TRAVEL = -((CELLS - 1) / CELLS) * 100;

/* Built as DOM rather than as JSX: until the row is actually reached the
   figure has to stay real text, so that a reader with JS off, or with motion
   reduced, or a crawler, gets the record instead of a column of zeroes. */
function buildReels(host, text) {
  const reels = [];
  const fragment = document.createDocumentFragment();

  for (const character of text) {
    if (character < "0" || character > "9") {
      const gap = document.createElement("span");
      gap.className = "odo-gap";
      gap.textContent = character;
      fragment.appendChild(gap);
      continue;
    }

    const slot = document.createElement("span");
    slot.className = "odo";

    const reel = document.createElement("span");
    reel.className = "odo-reel";

    for (let pass = 0; pass < PASSES; pass += 1) {
      for (let digit = 0; digit < 10; digit += 1) {
        const cell = document.createElement("span");
        cell.textContent = String(digit);
        reel.appendChild(cell);
      }
    }

    const landing = document.createElement("span");
    landing.textContent = character;
    reel.appendChild(landing);

    slot.appendChild(reel);
    fragment.appendChild(slot);
    reels.push(reel);
  }

  host.textContent = "";
  host.appendChild(fragment);
  host.dataset.odo = "true";

  return reels;
}

export default function Numbers() {
  const root = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const rows = gsap.utils.toArray(".ledger-row");

        gsap.set(rows, { autoAlpha: 0, y: 18 });
        gsap.set(".ledger-rule", { scaleX: 0 });

        const triggers = rows.map((row) =>
          ScrollTrigger.create({
            trigger: row,
            start: "top 88%",
            once: true,
            onEnter: () => {
              const figure = row.querySelector(".ledger-number");
              const reels = buildReels(figure, figure.textContent);
              /* One row is a bare count with no unit, so this is genuinely
                 absent rather than empty. */
              const unit = row.querySelector(".ledger-unit");

              const tl = gsap.timeline();

              tl.to(row, {
                autoAlpha: 1,
                y: 0,
                duration: 0.7,
                ease: "alpine",
              })
                .to(
                  row.querySelector(".ledger-rule"),
                  { scaleX: 1, duration: 0.9, ease: "alpine" },
                  0,
                )
                /* Every reel leaves at once and the durations fan out to the
                   right, so the column settles the way a real counter does:
                   the thousands stop first and the units keep spinning. */
                .to(
                  reels,
                  {
                    yPercent: TRAVEL,
                    ease: "power4.out",
                    duration: (i) => 1.05 + i * 0.17,
                  },
                  0.05,
                );

              /* The unit arrives after the reels have stopped, so the eye
                 reads the figure first and the unit confirms it. */
              if (unit) {
                tl.from(
                  unit,
                  { autoAlpha: 0, x: -10, duration: 0.5, ease: "alpine" },
                  "-=0.4",
                );
              }
            },
          }),
        );

        return () => triggers.forEach((trigger) => trigger.kill());
      });

      return () => mm.revert();
    },
    { scope: root },
  );

  return (
    <section className="numbers rail" ref={root} aria-labelledby="record-title">
      <div className="ledger-head seam-b">
        <h2 className="mono" id="record-title">
          Season record
        </h2>
        <span className="mono dim">2015 — 2026 · eleven seasons</span>
      </div>

      <dl className="ledger">
        {ROWS.map((row) => (
          <div className="ledger-row" key={row.label}>
            <dt className="mono ledger-label">{row.label}</dt>
            <dd className="ledger-figure">
              {/* Server-rendered at the final value, so the record still reads
                  correctly with JS off or motion reduced. */}
              <span className="ledger-number">{format(row.value)}</span>
              {row.unit ? <span className="ledger-unit">{row.unit}</span> : null}
            </dd>
            <span className="ledger-rule" aria-hidden="true" />
          </div>
        ))}
      </dl>
    </section>
  );
}
