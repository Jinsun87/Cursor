"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { audioUrl } from "@/lib/audio-url";
import { trackEvent } from "@/lib/analytics";

const SRC = "/sleep/psalm-23/chapter.mp3";
const IMAGE = "/images/sleep/psalm-23/s2.jpg";

/**
 * Psalm 23 from Sleep, playable right on the newsletter page, so visitors from the sleep
 * reels hear what Lampstand sounds like before they sign up.
 */
export function ListenSample() {
  const ref = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [ended, setEnded] = useState(false);
  const [loading, setLoading] = useState(false);
  const started = useRef(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onTime = () => setProgress(el.duration ? el.currentTime / el.duration : 0);
    const onEnd = () => {
      setPlaying(false);
      setEnded(true);
      trackEvent("newsletter_listen_finish", { chapter: "psalm-23" });
    };
    const onPause = () => setPlaying(false);
    const onPlay = () => setPlaying(true);
    const onPlaying = () => setLoading(false);
    const onWaiting = () => setLoading(true);
    el.addEventListener("timeupdate", onTime);
    el.addEventListener("ended", onEnd);
    el.addEventListener("pause", onPause);
    el.addEventListener("play", onPlay);
    el.addEventListener("playing", onPlaying);
    el.addEventListener("waiting", onWaiting);
    return () => {
      el.removeEventListener("timeupdate", onTime);
      el.removeEventListener("ended", onEnd);
      el.removeEventListener("pause", onPause);
      el.removeEventListener("play", onPlay);
      el.removeEventListener("playing", onPlaying);
      el.removeEventListener("waiting", onWaiting);
    };
  }, []);

  function toggle() {
    const el = ref.current;
    if (!el) return;
    if (el.paused) {
      if (!started.current) {
        started.current = true;
        trackEvent("newsletter_listen", { chapter: "psalm-23" });
      }
      setEnded(false);
      setLoading(true);
      el.play().catch(() => setLoading(false));
    } else {
      el.pause();
      setLoading(false);
    }
  }

  return (
    <div className="relative overflow-hidden rounded-2xl border" style={{ borderColor: "var(--line)" }}>
      <img src={IMAGE} alt="" className="absolute inset-0 h-full w-full object-cover" loading="lazy" />
      <div className="absolute inset-0" style={{ background: "linear-gradient(90deg, rgba(10,12,10,.88) 0%, rgba(10,12,10,.6) 60%, rgba(10,12,10,.35) 100%)" }} />
      <div className="relative flex items-center gap-4 p-5 sm:p-6">
        <button
          type="button"
          onClick={toggle}
          aria-label={playing ? "Pause Psalm 23" : "Play Psalm 23"}
          className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-white shadow-lg transition-transform active:scale-95"
          style={{ background: "var(--gold)" }}
        >
          {loading ? (
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-white/40 border-t-white" aria-hidden="true" />
          ) : playing ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
              <rect x="6" y="5" width="4" height="14" rx="1" />
              <rect x="14" y="5" width="4" height="14" rx="1" />
            </svg>
          ) : (
            <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" style={{ marginLeft: 3 }}>
              <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5Z" />
            </svg>
          )}
        </button>
        <div className="min-w-0 flex-1 text-white">
          <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--gold)" }}>
            Hear what it sounds like
          </p>
          <p className="mt-0.5 font-display text-xl leading-snug">Psalm 23, read softly for sleep</p>
          <p className="mt-0.5 text-sm text-white/75">
            {loading ? (
              "Loading\u2026"
            ) : ended ? (
              <>
                Every chapter is read like this.{" "}
                <Link href="/?tab=sleep&utm_source=newsletter_page&utm_medium=web&utm_content=psalm-23" className="underline underline-offset-2">
                  Keep listening in Sleep
                </Link>
              </>
            ) : (
              "About a minute, word for word from the Bible."
            )}
          </p>
          <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/20" aria-hidden="true">
            <div className="h-full rounded-full" style={{ width: `${progress * 100}%`, background: "var(--gold)" }} />
          </div>
        </div>
      </div>
      <audio ref={ref} src={audioUrl(SRC)} preload="metadata" />
    </div>
  );
}
