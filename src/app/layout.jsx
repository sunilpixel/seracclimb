import localFont from "next/font/local";
import "./globals.css";

import SmoothScroll from "@/components/SmoothScroll";
import AltitudeSystem from "@/components/AltitudeSystem";
import Grain from "@/components/Grain";

/* next/font/local will not emit a font-stretch range on its own, and without one
   the wdth axis is dead: every headline silently renders at width 100. The
   `declarations` array is the only way to get the range into the @font-face. */
const display = localFont({
  src: "./fonts/Bricolage-Variable.woff2",
  variable: "--ff-display",
  weight: "200 800",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
});

const body = localFont({
  src: "./fonts/Instrument-Variable.woff2",
  variable: "--ff-body",
  weight: "400 700",
  display: "swap",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
});

const mono = localFont({
  src: "./fonts/JetBrains-Variable.woff2",
  variable: "--ff-mono",
  weight: "100 800",
  display: "swap",
});

export const metadata = {
  title: "SERAC — High-altitude expeditions, Himalaya",
  description:
    "Six expeditions a year in the Nepal and Tibet Himalaya. Six climbers, one rope team, no exceptions. Applications reviewed by the lead guide.",
  metadataBase: new URL("https://serac.example"),
  openGraph: {
    title: "SERAC — High-altitude expeditions, Himalaya",
    description:
      "Six expeditions a year. Six climbers, one rope team, no exceptions.",
    type: "website",
  },
};

export const viewport = {
  themeColor: "#06080b",
  colorScheme: "dark",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${display.variable} ${body.variable} ${mono.variable}`}
    >
      <body>
        <SmoothScroll>{children}</SmoothScroll>
        <AltitudeSystem />
        <Grain />
      </body>
    </html>
  );
}
