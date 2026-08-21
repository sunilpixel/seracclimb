"use client";

import { useRef } from "react";
import { gsap, useGSAP, ScrollTrigger } from "@/lib/gsap";

/* The diagram is drawn in one fixed user space and scaled by the viewBox, so
   every number below is a coordinate in that space and nothing here depends on
   the size of the window. */
const VIEW = { w: 1200, h: 620 };

/* The route, bottom-left to top-right. Node positions are read back off this
   path at runtime rather than being typed twice, so a marker cannot drift off
   the line when the curve is edited. */
const ROUTE =
  "M 62 508 C 148 500 196 488 246 460 C 306 426 308 412 364 394 C 428 374 478 364 536 344 C 598 322 618 294 676 266 C 738 236 768 208 826 184 C 880 162 898 160 944 150 C 998 138 1018 120 1068 100 C 1104 86 1116 74 1146 58";

/* The flank under the route, closed off the bottom of the frame. */
const FLANK = `${ROUTE} L 1200 44 L 1200 620 L 0 620 L 0 520 Z`;

/* Two fixed points anchor the altitude scale: the col at the start of the path
   and the summit at the end. Everything else on the vertical axis is read
   through this, so a rule labelled 8400 m is genuinely at 8400 m. */
const FLOOR = { y: 508, alt: 7950 };
const CEIL = { y: 58, alt: 8849 };

const yOf = (alt) =>
  FLOOR.y + ((alt - FLOOR.alt) * (CEIL.y - FLOOR.y)) / (CEIL.alt - FLOOR.alt);

const RULES = [8000, 8200, 8400, 8600, 8800];

/* Above here a helicopter cannot hover and a party cannot carry you. */
const NO_RESCUE = 8500;

/* `at` is a fraction of the drawn line, which is also the timeline position the
   marker lights up at, so the two can never disagree. `mins` is minutes past
   midnight on a clock that started the night before. */
const WAYPOINTS = [
  {
    at: 0,
    time: "23:40",
    mins: 1420,
    alt: 7950,
    label: "Camp IV, south col",
    note: "We leave the col in the dark. Oxygen on at two litres, nobody sits down, and the tents stay standing in case we are back inside four hours.",
    side: "below",
    align: "start",
  },
  {
    at: 0.21,
    time: "02:15",
    mins: 1575,
    alt: 8230,
    label: "Triangular face",
    note: "Forty degrees of wind-hardened snow with nothing to look at but the head torch in front of you. It is the coldest anyone will be all season.",
    side: "above",
    align: "center",
  },
  {
    at: 0.44,
    time: "04:35",
    mins: 1715,
    alt: 8400,
    label: "The balcony",
    note: "First light, and the first bottle change. Anyone behind schedule at the balcony turns around at the balcony, and that conversation happens here rather than higher.",
    side: "below",
    align: "center",
  },
  {
    at: 0.68,
    time: "06:50",
    mins: 1850,
    alt: 8749,
    label: "South summit",
    note: "The last place with room to turn six people around cleanly. Above it the ridge is a metre wide with two kilometres of air off the Kangshung side.",
    side: "above",
    align: "center",
  },
  {
    at: 0.84,
    time: "07:40",
    mins: 1900,
    alt: 8790,
    label: "Hillary step",
    note: "One climber on the rope at a time. We do not pass and we do not get passed, and if there is a queue we wait in it on our own oxygen budget.",
    side: "below",
    align: "center",
  },
  {
    at: 1,
    time: "08:25",
    mins: 1945,
    alt: 8849,
    label: "Summit",
    note: "Fifteen minutes. Photographs, one radio call to base, and then the half of the day that actually kills people.",
    side: "above",
    align: "end",
  },
];

const clock = (mins) => {
  const h = Math.floor(mins / 60) % 24;
  return `${String(h).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;
};

export default function SummitDay() {
  const root = useRef(null);
  const pinRef = useRef(null);
  const stageRef = useRef(null);
  const lineRef = useRef(null);
  const climberRef = useRef(null);
  const timeRef = useRef(null);
  const altRef = useRef(null);
  const barRef = useRef(null);

  useGSAP(
    () => {
      const stage = stageRef.current;
      const line = lineRef.current;
      const nodes = gsap.utils.toArray(".summit-node");

      /* Node positions are read back off the path itself. getScreenCTM already
         carries the viewBox scale and the letterboxing, so this stays correct
         at any window size without re-deriving preserveAspectRatio by hand. */
      const place = () => {
        const total = line.getTotalLength();
        const ctm = line.getScreenCTM();
        if (!total || !ctm) return;

        const box = stage.getBoundingClientRect();

        nodes.forEach((node, i) => {
          const point = line
            .getPointAtLength(WAYPOINTS[i].at * total)
            .matrixTransform(ctm);

          gsap.set(node, { x: point.x - box.left, y: point.y - box.top });
        });
      };

      place();
      ScrollTrigger.addEventListener("refreshInit", place);

      const mm = gsap.matchMedia();

      mm.add(
        {
          desktop:
            "(min-width: 768px) and (prefers-reduced-motion: no-preference)",
          handheld:
            "(max-width: 767px) and (prefers-reduced-motion: no-preference)",
        },
        (context) => {
          const { desktop } = context.conditions;
          const notes = gsap.utils.toArray(".summit-note");
          const panel = stage.parentElement.querySelector(".summit-notes");

          /* The overlay stack is switched on from here, never from CSS: with
             no JS, or with motion reduced, the notes have to stay a readable
             list instead of six paragraphs printed on top of each other. */
          if (desktop) panel.dataset.mode = "swap";

          gsap.set(line, { drawSVG: "0% 0%" });
          gsap.set(climberRef.current, { autoAlpha: 1 });
          gsap.set(".summit-dot", { scale: 0 });
          gsap.set(".summit-tick", { scaleY: 0 });
          gsap.set(".summit-label", { autoAlpha: 0, y: 10 });
          if (desktop) gsap.set(notes, { autoAlpha: 0, y: 14 });

          let printedTime = "";
          let printedAlt = -1;

          /* Direct textContent writes on a scrubbed timeline. Anything that
             goes through React state here re-renders six waypoints a frame. */
          const paint = (t) => {
            const p = gsap.utils.clamp(0, 1, t);

            let i = 1;
            while (i < WAYPOINTS.length - 1 && WAYPOINTS[i].at < p) i += 1;

            const from = WAYPOINTS[i - 1];
            const to = WAYPOINTS[i];
            const span = to.at - from.at || 1;
            const local = gsap.utils.clamp(0, 1, (p - from.at) / span);

            const time = clock(
              Math.round(from.mins + (to.mins - from.mins) * local),
            );
            const alt = Math.round(from.alt + (to.alt - from.alt) * local);

            if (time !== printedTime) {
              printedTime = time;
              timeRef.current.textContent = time;
            }

            if (alt !== printedAlt) {
              printedAlt = alt;
              altRef.current.textContent = String(alt);
            }

            barRef.current.style.transform = `scaleX(${p})`;
          };

          const tl = gsap.timeline({
            /* time(), not progress(). Both the line and the marker are one
               second long, so the timeline's clock and the fraction of the
               route drawn are the same number — whereas progress() is divided
               by the total duration, and one marker tween running past the
               second would silently shift the readout off the drawing. */
            onUpdate() {
              paint(this.time());
            },
            scrollTrigger: {
              trigger: pinRef.current,
              pin: desktop ? pinRef.current : false,
              pinType: "transform",
              anticipatePin: 1,
              scrub: desktop ? 0.7 : 0.5,
              start: desktop ? "top top" : "top 82%",
              end: desktop ? "+=210%" : "bottom 45%",
              invalidateOnRefresh: true,
            },
          });

          tl.fromTo(
            line,
            { drawSVG: "0% 0%" },
            { drawSVG: "0% 100%", ease: "none", duration: 1 },
            0,
          ).to(
            climberRef.current,
            {
              motionPath: {
                path: line,
                align: line,
                alignOrigin: [0.5, 0.5],
                autoRotate: false,
              },
              ease: "none",
              duration: 1,
            },
            0,
          );

          /* Every marker sits at its own fraction of the line, so one scrubbed
             timeline lights them in order going down and puts them out in
             reverse going back up, without a single extra trigger. */
          nodes.forEach((node, i) => {
            const dot = node.querySelector(".summit-dot");
            const tick = node.querySelector(".summit-tick");
            const label = node.querySelector(".summit-label");
            /* Placed so each tween *lands* on the waypoint rather than
               starting there: the marker lights as the line reaches it, and
               nothing runs past the end of the second the line takes. */
            const at = WAYPOINTS[i].at;
            const lands = (length) => Math.max(0, at - length);

            if (i === 0) {
              /* The col is where the day starts, so it is already lit when the
                 diagram arrives. A chart whose first frame is empty reads as
                 broken rather than as waiting. */
              gsap.set(dot, { scale: 1 });
              gsap.set(tick, { scaleY: 1 });
              gsap.set(label, { autoAlpha: 1, y: 0 });
              if (desktop) gsap.set(notes[0], { autoAlpha: 1, y: 0 });
            } else {
              /* The dot lands a little ahead of its label, so the marker is
                 already on the line by the time the caption resolves. */
              tl.to(
                dot,
                { scale: 1, duration: 0.07, ease: "back.out(2.4)" },
                lands(0.09),
              )
                .to(
                  tick,
                  { scaleY: 1, duration: 0.07, ease: "power2.out" },
                  lands(0.09),
                )
                .to(
                  label,
                  { autoAlpha: 1, y: 0, duration: 0.07, ease: "power3.out" },
                  lands(0.07),
                );

              if (desktop) {
                tl.to(
                  notes[i],
                  { autoAlpha: 1, y: 0, duration: 0.035, ease: "power2.out" },
                  lands(0.035),
                );
              }
            }

            if (!desktop) return;

            /* A hard cut rather than a cross-fade: two paragraphs of body copy
               overlapping at half opacity are unreadable at every point of the
               transition. The outgoing note finishes leaving on exactly the
               frame the next one starts arriving, so it is a cut with no
               overlap and no blank panel either. */
            const next = WAYPOINTS[i + 1];
            if (next) {
              tl.to(
                notes[i],
                { autoAlpha: 0, y: -12, duration: 0.035, ease: "power2.in" },
                Math.max(0, next.at - 0.07),
              );
            }
          });

          paint(0);

          return () => {
            delete panel.dataset.mode;
            tl.scrollTrigger?.kill();
            tl.kill();
          };
        },
      );

      return () => {
        ScrollTrigger.removeEventListener("refreshInit", place);
        mm.revert();
      };
    },
    { scope: root },
  );

  return (
    <section className="summit" ref={root} id="summit">
      <div className="rail section-head seam">
        <div>
          <span className="camp mono">
            <span className="camp-id">BAL</span>
            <span className="camp-alt">8400 M</span>
          </span>
          <h2 className="display-md" style={{ marginTop: "0.6rem" }}>
            Summit day
          </h2>
        </div>
        <p className="mono dim" style={{ maxWidth: "26ch" }}>
          Nine hours off the col, drawn to scale. The clock on the left is the
          one we actually work to.
        </p>
      </div>

      <div className="summit-pin" ref={pinRef}>
        <div className="summit-readout mono">
          <span className="summit-gauge">
            <span className="dim">Elapsed</span>
            <b ref={timeRef}>23:40</b>
          </span>
          <span className="summit-gauge">
            <span className="dim">Altitude</span>
            <b>
              <span ref={altRef}>7950</span> m
            </b>
          </span>
          <span className="summit-progress" aria-hidden="true">
            <span ref={barRef} />
          </span>
        </div>

        <div className="summit-stage" ref={stageRef}>
          <svg
            className="summit-svg"
            viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}
            preserveAspectRatio="xMidYMid meet"
            role="img"
            aria-label="Altitude profile of summit day, from Camp IV on the south col at 7950 metres to the summit at 8849 metres."
          >
            <defs>
              <linearGradient id="summit-flank-fill" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0%"
                  stopColor="var(--color-seam)"
                  stopOpacity="0.62"
                />
                <stop
                  offset="100%"
                  stopColor="var(--color-void)"
                  stopOpacity="0"
                />
              </linearGradient>
            </defs>

            <rect
              className="summit-zone"
              x="0"
              y="0"
              width={VIEW.w}
              height={yOf(NO_RESCUE)}
            />
            <line
              className="summit-zone-rule"
              x1="0"
              y1={yOf(NO_RESCUE)}
              x2={VIEW.w}
              y2={yOf(NO_RESCUE)}
            />
            {/* Left, not right. The route is still down in the bottom corner
                at this height, whereas the right-hand end of the rule is
                exactly where the last two waypoint labels hang. */}
            <text
              className="summit-zone-label"
              x="12"
              y={yOf(NO_RESCUE) - 13}
            >
              8500 m · nothing flies up here
            </text>

            {RULES.map((alt) => (
              <g key={alt}>
                <line
                  className="summit-rule"
                  x1="0"
                  y1={yOf(alt)}
                  x2={VIEW.w}
                  y2={yOf(alt)}
                />
                <text className="summit-rule-label" x="12" y={yOf(alt) - 10}>
                  {alt}
                </text>
              </g>
            ))}

            <path
              className="summit-flank"
              d={FLANK}
              fill="url(#summit-flank-fill)"
            />
            <path className="summit-track" d={ROUTE} />
            <path className="summit-line" d={ROUTE} ref={lineRef} />

            <g className="summit-climber" ref={climberRef}>
              <circle className="summit-climber-ring" r="17" />
              <circle className="summit-climber-core" r="3.4" />
            </g>
          </svg>

          {WAYPOINTS.map((point) => (
            <div
              className="summit-node"
              key={point.label}
              data-side={point.side}
              data-align={point.align}
              aria-hidden="true"
            >
              <span className="summit-tick" />
              <span className="summit-dot" />
              <span className="summit-label mono">
                <b>{point.time}</b>
                <span>{point.label}</span>
                <em>{point.alt} m</em>
              </span>
            </div>
          ))}
        </div>

        <div className="summit-notes rail">
          {WAYPOINTS.map((point) => (
            <article className="summit-note" key={point.label}>
              <span className="mono summit-note-head">
                <b>{point.time}</b>
                <span>{point.label}</span>
                <em className="dim">{point.alt} m</em>
              </span>
              <p>{point.note}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
