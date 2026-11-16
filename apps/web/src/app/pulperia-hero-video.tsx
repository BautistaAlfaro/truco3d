"use client";

import { useEffect, useRef, useState } from "react";
import { shouldPlayHeroVideo } from "../lib/hero-playback";

/** Graceful local video fallback: image is still visible until the video can play. */
export function PulperiaHeroVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let onScreen = true;

    const synchronize = () => {
      if (shouldPlayHeroVideo({
        pageVisible: !document.hidden,
        onScreen,
        prefersReducedMotion: reducedMotion.matches
      })) {
        void video.play().catch(() => undefined);
      } else {
        video.pause();
      }
    };

    const observer = typeof IntersectionObserver !== "undefined"
      ? new IntersectionObserver(entries => {
          onScreen = entries.some(entry => entry.isIntersecting);
          synchronize();
        }, { threshold: 0.05 })
      : null;
    observer?.observe(video);
    document.addEventListener("visibilitychange", synchronize);
    reducedMotion.addEventListener?.("change", synchronize);
    synchronize();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", synchronize);
      reducedMotion.removeEventListener?.("change", synchronize);
    };
  }, []);

  return (
    <div className="fl-artwork" role="img" aria-label="Cuatro animales antropomórficos jugando Truco en una pulpería nocturna con cartel de neón Liar's Truco">
      <div className="fl-art-fallback" aria-hidden="true"/>
      {!failed && (
        <video
          ref={ref}
          className="fl-video"
          style={{ opacity: ready ? 1 : 0, transition: "opacity 350ms ease" }}
          playsInline
          muted
          autoPlay
          loop
          preload="metadata"
          poster="/launch/hero-pulperia.png"
          onCanPlay={() => setReady(true)}
          onError={() => setFailed(true)}
          aria-hidden="true"
        >
          <source src="/launch/hero-pulperia.mp4" type="video/mp4" />
          <source src="/launch/hero-pulperia.webm" type="video/webm" onError={() => setFailed(true)} />
        </video>
      )}
    </div>
  );
}
