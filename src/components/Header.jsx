"use client";

import { useRef } from "react";
import { gsap, useGSAP, ScrollTrigger, Flip, onReady } from "@/lib/gsap";

const LINKS = [
  { label: "Range", href: "#range" },
  { label: "Ascent", href: "#ascent" },
  { label: "Summit day", href: "#summit" },
  { label: "Log", href: "#log" },
  { label: "Apply", href: "#apply", always: true },
];

export default function Header() {
  const root = useRef(null);
  const navRef = useRef(null);
  const markerRef = useRef(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();

      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.set(root.current, { autoAlpha: 0, y: -14 });

        const off = onReady(() => {
          gsap.to(root.current, {
            autoAlpha: 1,
            y: 0,
            duration: 1,
            ease: "alpine",
            delay: 0.15,
          });
        });

        /* Hidden on the way down, back on the way up, and never in the first
           screen — a header that disappears while you are still reading the
           headline reads as a bug rather than as chrome getting out of the
           way. yPercent, because the intro above owns `y`. */
        let hidden = false;

        const bar = ScrollTrigger.create({
          start: 0,
          end: "max",
          onUpdate: (self) => {
            const away = self.direction === 1 && self.scroll() > 720;
            if (away === hidden) return;
            hidden = away;

            gsap.to(root.current, {
              yPercent: away ? -140 : 0,
              duration: 0.55,
              ease: "alpine",
              overwrite: "auto",
            });
          },
        });

        return () => {
          off();
          bar.kill();
        };
      });

      /* The indicator only exists where every link is actually on screen.
         Below that breakpoint the wide links are display:none, and Flip
         cannot fit a marker to a box with no dimensions. */
      mm.add(
        "(min-width: 861px) and (prefers-reduced-motion: no-preference)",
        () => {
          const marker = markerRef.current;
          const links = gsap.utils.toArray(".nav-link", navRef.current);

          let active = -1;
          let shown = -1;
          let move;

          /* Flip.fit is doing the real work here: it measures the target link
             and animates the marker's own box onto it, so one element tracks
             five different widths without a single hard-coded number. */
          const fitTo = (index, instant) => {
            if (index === shown) return;

            const from = shown;
            shown = index;

            if (index < 0) {
              gsap.to(marker, { autoAlpha: 0, duration: 0.3 });
              return;
            }

            move?.kill();
            /* Coming back from nothing, the fit is instant: sliding a marker
               in from a link the reader has already left is a stray movement
               with no meaning behind it. */
            move = Flip.fit(marker, links[index], {
              duration: instant || from < 0 ? 0 : 0.55,
              ease: "alpine",
            });

            gsap.to(marker, { autoAlpha: 1, duration: 0.3 });
          };

          const triggers = LINKS.map((link, i) => {
            const section = document.querySelector(link.href);
            if (!section) return null;

            return ScrollTrigger.create({
              trigger: section,
              start: "top 42%",
              end: "bottom 42%",
              onToggle: (self) => {
                if (!self.isActive) return;
                active = i;
                fitTo(i);
              },
              onLeaveBack: () => {
                /* Scrolled back above the first tracked section: nothing is
                   current, so the marker leaves rather than sticking to a
                   link the reader is no longer in. */
                if (i === 0) {
                  active = -1;
                  fitTo(-1);
                }
              },
            });
          }).filter(Boolean);

          const onEnter = (event) =>
            fitTo(links.indexOf(event.currentTarget));
          const onLeave = () => fitTo(active);

          links.forEach((link) => {
            link.addEventListener("pointerenter", onEnter);
            link.addEventListener("pointerleave", onLeave);
            link.addEventListener("focus", onEnter);
            link.addEventListener("blur", onLeave);
          });

          /* A resize changes every link box, and the marker is still sitting
             on the old one. Re-fit without a tween so it never animates
             sideways while the window is being dragged. */
          const remeasure = () => {
            if (shown < 0) return;
            const index = shown;
            shown = -1;
            fitTo(index, true);
          };

          ScrollTrigger.addEventListener("refreshInit", remeasure);

          return () => {
            ScrollTrigger.removeEventListener("refreshInit", remeasure);
            links.forEach((link) => {
              link.removeEventListener("pointerenter", onEnter);
              link.removeEventListener("pointerleave", onLeave);
              link.removeEventListener("focus", onEnter);
              link.removeEventListener("blur", onLeave);
            });
            triggers.forEach((trigger) => trigger.kill());
            move?.kill();
          };
        },
      );

      return () => mm.revert();
    },
    { scope: root },
  );

  /* Anchors have to go through Lenis, or the smooth layer and the native
     scroll position end up disagreeing about where the page is. */
  const jump = (event, href) => {
    const target = document.querySelector(href);
    if (!target) return;
    event.preventDefault();
    const lenis = window.__seracLenis;
    if (lenis) lenis.scrollTo(target, { offset: -1 });
    else target.scrollIntoView({ behavior: "auto", block: "start" });
  };

  return (
    <header className="site-header rail" ref={root}>
      <a className="wordmark" href="#top">
        Serac
      </a>

      <nav className="nav" aria-label="Sections" ref={navRef}>
        <span className="nav-marker" ref={markerRef} aria-hidden="true" />

        {LINKS.map((link) => (
          <a
            key={link.href}
            className={`mono link-quiet nav-link${link.always ? "" : " nav-wide"}`}
            href={link.href}
            onClick={(event) => jump(event, link.href)}
          >
            {link.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
