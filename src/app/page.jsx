import Preloader from "@/components/Preloader";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Marquee from "@/components/Marquee";
import Briefing from "@/components/Briefing";
import Range from "@/components/Range";
import Expeditions from "@/components/Expeditions";
import Ridge from "@/components/Ridge";
import SummitDay from "@/components/SummitDay";
import Log from "@/components/Log";
import Numbers from "@/components/Numbers";
import Outro from "@/components/Outro";
import Cursor from "@/components/Cursor";

export default function Home() {
  return (
    <>
      <Preloader />
      <Header />

      <main>
        <Hero />
        <Marquee />
        <Briefing />
        <Range />
        <Expeditions />
        <Ridge />
        <SummitDay />
        <Log />
        <Numbers />
        <Outro />
      </main>

      <Cursor />
    </>
  );
}
