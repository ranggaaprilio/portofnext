"use client";
import AboutMe from "@/app/_components/about/main";
import Background from "@/app/_components/background";
import CommandBar from "@/app/_components/command-bar/main";
import Hero from "@/app/_components/hero/main";
import Mission from "@/app/_components/mission/main";
import Navbar from "@/app/_components/navbar/main";
import LazySpaceCanvas from "@/app/_components/three/lazy-space-canvas";
import WarpFlash from "@/app/_components/three/warp-flash";
import ScrollProgressBar from "@/app/_components/ui/scroll-progress-bar";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { MotionConfig } from "framer-motion";
import { useCallback, useState } from "react";

export default function Home() {
  const [commandOpen, setCommandOpen] = useState(false);
  const openCommand = useCallback(() => setCommandOpen(true), []);

  return (
    <MotionConfig reducedMotion="user">
      <SpeedInsights />
      <ScrollProgressBar />
      <Background />
      <LazySpaceCanvas />
      <WarpFlash />
      <Navbar />
      <Hero onOpenCommand={openCommand} />
      <main id="main-content" className="md:mx-8" aria-label="Main Content">
        <Mission />
        <AboutMe />
      </main>
      <CommandBar open={commandOpen} onOpenChange={setCommandOpen} />
    </MotionConfig>
  );
}
