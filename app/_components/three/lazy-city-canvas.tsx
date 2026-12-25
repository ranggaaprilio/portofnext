"use client";

import { useWebglCapable } from "@/hooks/use-webgl-capable";
import { motion, useScroll, useTransform } from "framer-motion";
import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";

const CityCanvas = dynamic(() => import("./city-canvas"), { ssr: false });

type ErrorBoundaryProps = { children: ReactNode };
type ErrorBoundaryState = { hasError: boolean };

class CanvasErrorBoundary extends Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  render() {
    return this.state.hasError ? null : this.props.children;
  }

  componentDidCatch(error: Error) {
    if (process.env.NODE_ENV === "development") {
      console.error("CanvasErrorBoundary caught:", error);
    }
  }
}

/**
 * Full-page city scene pinned behind the content. Sized to the large
 * viewport (lvh) so the mobile address bar showing/hiding doesn't resize the
 * canvas. Falls back to the plain CSS Background (rendered underneath) when
 * WebGL isn't a good fit.
 */
const LazyCityCanvas = () => {
  const capable = useWebglCapable({ allowTouch: true });

  // Past the hero the scene turns into a backdrop, so the copy stays readable.
  const { scrollY } = useScroll();
  const scrim = useTransform(scrollY, [200, 900], [0, 0.78]);

  if (!capable) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-lvh"
    >
      <CanvasErrorBoundary>
        <CityCanvas />
      </CanvasErrorBoundary>
      <motion.div
        style={{ opacity: scrim }}
        className="absolute inset-0 bg-background"
      />
      <div className="scanlines absolute inset-0" />
    </div>
  );
};

export default LazyCityCanvas;
