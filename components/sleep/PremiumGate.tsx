"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useApp } from "@/lib/store";
import { useSleepAudio } from "@/lib/sleep/sleep-audio";
import { FOUNDING_PRICE } from "@/lib/founding";
import { trackEvent } from "@/lib/analytics";
import { SHELF } from "@/lib/sleep/books";
import { chapterLabel } from "@/lib/sleep/label";
import { WALK_SECONDS } from "@/lib/sleep/chapters";
import "./sleep.css";

/**
 * Shown instead of playing when someone without Premium opens a Premium chapter in Sleep
 * (Exodus onwards, and the stories), from anywhere: the shelf, Tonight's chapter, Up next, the
 * reading plan. Walk is free, so a chapter of Scripture offers its Walk reading instead.
 */
export function PremiumGate() {
  const s = useSleepAudio();
  const { user } = useApp();
  const locked = s.locked;

  useEffect(() => {
    if (locked) trackEvent("premium_gate", { book: locked.chapter.book, chapter: locked.chapter.chapter, mode: locked.mode });
  }, [locked]);

  if (!locked) return null;
  const { chapter, mode } = locked;
  const bookName = SHELF.find((b) => (b.book ?? b.name) === chapter.book)?.name ?? chapter.book;
  const story = chapter.kind === "story";
  const lifetime = Boolean(process.env.NEXT_PUBLIC_PADDLE_LIFETIME_PRICE_ID);
  const walkReady = !story && (WALK_SECONDS[chapter.slug] ?? 0) > 0;

  return (
    <div className="pg-wrap" onClick={s.dismissLocked}>
      <div className="sf-sheet pg-sheet" role="dialog" aria-modal="true" aria-labelledby="pg-title" onClick={(e) => e.stopPropagation()}>
        <div className="sf-sheet-head">
          <h2 id="pg-title">
            {story ? `${bookName} is part of Premium` : `Sleep for ${bookName} is part of Premium`}
          </h2>
          <button type="button" className="sf-icon" aria-label="Close" onClick={s.dismissLocked}>
            <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        {user?.premium ? (
          <>
            <p>Your Premium is on.</p>
            <button type="button" className="pg-primary" onClick={() => s.open(chapter, { mode })}>
              Play {chapterLabel(chapter)}
            </button>
          </>
        ) : (
          <>
            <p>
              {story
                ? `Genesis and ten well-loved Psalms are free to hear. ${bookName} and the other story series are for Premium members, read softly for the night, with a painting for every scene.`
                : `Every chapter is free to hear in Walk, the clear reading for the day. Sleep, the same chapter read softly for the night, is for Premium members; Genesis and ten well-loved Psalms are free in Sleep too.`}
            </p>
            <p className="pg-price">
              $4.99 a month or $39.99 a year, both with 7 days free.
              {lifetime ? ` Or become a founding member: $${FOUNDING_PRICE} once, Pro for life.` : ""}
            </p>
            <Link href="/pricing" className="pg-primary" onClick={s.dismissLocked}>
              Try Premium free for 7 days
            </Link>
            {walkReady ? (
              <button type="button" className="pg-secondary" onClick={() => s.open(chapter, { mode: "walk" })}>
                Listen free in Walk instead
              </button>
            ) : null}
            <button type="button" className="pg-secondary" onClick={s.dismissLocked}>
              Not now
            </button>
          </>
        )}
      </div>
    </div>
  );
}
