"use client";

import { useApp } from "@/lib/store";
import { Fragment, useEffect, useRef, useState } from "react";
import type { SleepChapter } from "@/lib/sleep/types";
import { useSleepAudio, type ReadingMode } from "@/lib/sleep/sleep-audio";
import { useReadingProgress, type ChapterProgress } from "@/lib/sleep/progress";
import { COMING_SOON, SHELF, STORY_SERIES, storyGroups, type ComingSoonShelf, type ShelfBook, type StorySeries } from "@/lib/sleep/books";
import { FREE_PSALMS, isFreeChapter } from "@/lib/sleep/access";
import { STORY_CHAPTERS, STORY_SECONDS } from "@/lib/stories/chapters";

type TileState = "heard" | "started" | "new" | "unrecorded";

/** Chapter tiles in a row; .shelf-grid in sleep.css has the same number of columns. */
const ROW = 5;
const STRIP_ID = "shelf-chapter-card";

function stateOf(recorded: boolean, p: ChapterProgress | undefined): TileState {
  if (!recorded) return "unrecorded";
  if (p && p.verse > 1) return "started";
  if (p?.done) return "heard";
  return "new";
}

/**
 * The shelf under the Walk and Sleep cards: the list of books, and a book's
 * chapters (a grid grouped by story) once it is opened. Tapping a chapter shows what it is and
 * where the reader stopped, with Play; nothing starts until Play is pressed.
 */
export function BookShelf({
  mode,
  chapters,
  seconds,
  tonightSlug,
}: {
  mode: ReadingMode;
  chapters: SleepChapter[];
  seconds: Record<string, number>;
  tonightSlug: string;
}) {
  const s = useSleepAudio();
  const progress = useReadingProgress();
  const { user } = useApp();
  const memberPremium = Boolean(user?.premium);
  // Walk is free for every book; only Sleep locks Premium books for people without Premium.
  const gated = mode === "sleep" && !memberPremium;
  const bySlug = new Map(chapters.map((c) => [c.slug, c]));
  // Starts on the list of books; a book's chapters show only once it is opened.
  const [bookSlug, setBookSlug] = useState<string | null>(null);
  const [selected, setSelected] = useState<number | null>(null);
  const book = SHELF.find((b) => b.slug === bookSlug && !b.comingSoon);
  // Stories are recorded for Sleep only, so they sit on the Sleep shelf.
  const series = mode === "sleep" ? STORY_SERIES.find((x) => x.slug === bookSlug) : undefined;

  if (series) {
    return <SeriesShelf series={series} premium={memberPremium} onBack={() => setBookSlug(null)} />;
  }

  const minutes = (slug: string) => Math.max(1, Math.round((seconds[slug] ?? 0) / 60));
  const tally = (b: ShelfBook) => {
    const slugs = Array.from({ length: b.chapters }, (_, i) => `${b.slug}-${i + 1}`);
    const ready = slugs.filter((x) => bySlug.has(x));
    return {
      ready: ready.length,
      heard: ready.filter((x) => progress[x]?.done && !(progress[x].verse > 1)).length,
      totalMin: Math.round(ready.reduce((n, x) => n + (seconds[x] ?? 0), 0) / 60),
    };
  };

  // In a Premium book, the chapters someone without Premium may still hear (the free Psalms).
  const freeHere = (n: number) => Boolean(book?.premium) && gated && isFreeChapter(book!.book ?? book!.name, n);
  const freeNote = Boolean(book?.premium) && gated && book?.slug === "psalm";

  if (!book) {
    return (
      <section className="shelf" aria-label="Books">
        <h3 className="shelf-h">The Bible</h3>
        <ul className="shelf-books">
          {SHELF.map((b) => {
            const t = tally(b);
            // Premium books look locked only to people without Premium; they can still open them to browse.
            const locked = b.comingSoon || (b.premium && gated);
            return (
              <li key={b.slug}>
                <button
                  type="button"
                  className={`shelf-book${locked ? " is-locked" : ""}`}
                  disabled={b.comingSoon}
                  onClick={() => {
                    setBookSlug(b.slug);
                    setSelected(null);
                  }}
                >
                  <Cover book={b} locked={Boolean(locked)} />
                  <span className="shelf-book-text">
                    <strong>{b.name}</strong>
                    <small>{b.section}</small>
                    <span className="shelf-book-meta">
                      {b.comingSoon ? (
                        <>
                          <Padlock /> {mode === "sleep" ? "Premium · coming soon" : "Coming soon"}
                        </>
                      ) : locked ? (
                        <>
                          <Padlock /> Premium · {b.slug === "psalm" ? `${FREE_PSALMS.length} Psalms free · ` : ""}
                          {t.ready} of {b.chapters} chapters ready
                        </>
                      ) : (
                        `${t.ready} of ${b.chapters} chapters ready · ${t.totalMin} min`
                      )}
                    </span>
                  </span>
                  {b.comingSoon ? null : (
                    <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="shelf-chev">
                      <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
        {mode === "sleep" ? (
          <>
            <h3 className="shelf-h">Stories</h3>
            <ul className="shelf-books">
              {STORY_SERIES.map((x) => {
                const episodes = STORY_CHAPTERS.filter((c) => c.book === x.name);
                const totalMin = Math.round(episodes.reduce((n, c) => n + (STORY_SECONDS[c.slug] ?? 0), 0) / 60);
                const locked = x.premium && !memberPremium;
                return (
                  <li key={x.slug}>
                    <button
                      type="button"
                      className={`shelf-book${locked ? " is-locked" : ""}`}
                      onClick={() => {
                        setBookSlug(x.slug);
                        setSelected(null);
                      }}
                    >
                      <Cover book={x} locked={Boolean(locked)} />
                      <span className="shelf-book-text">
                        <strong>{x.name}</strong>
                        <small>{x.section}</small>
                        <span className="shelf-book-meta">
                          {locked ? <Padlock /> : null}
                          {locked ? "Premium · " : ""}
                          {episodes.length} stories · {totalMin} min · {x.narrator}
                        </span>
                      </span>
                      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" className="shelf-chev">
                        <path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        ) : null}
        {COMING_SOON.length ? (
          <>
            <h3 className="shelf-h">Coming soon</h3>
            <ul className="shelf-books">
              {COMING_SOON.map((b) => (
                <li key={b.slug}>
                  <button type="button" className="shelf-book is-locked" disabled>
                    <Cover book={b} locked />
                    <span className="shelf-book-text">
                      <strong>{b.name}</strong>
                      <small>{b.section}</small>
                      <span className="shelf-book-meta">
                        <Padlock /> Premium · coming soon
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
    );
  }

  const t = tally(book);
  const sel = selected ? bySlug.get(`${book.slug}-${selected}`) : undefined;

  return (
    <section className="shelf" aria-label={book.name}>
      <button type="button" className="shelf-back" onClick={() => setBookSlug(null)}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        All books
      </button>

      <header className="shelf-head">
        <Cover book={book} large locked={Boolean(book.premium) && gated} />
        <div>
          <h3>{book.name}</h3>
          <p>
            {book.testament} · {book.chapters} chapters · {book.section}
          </p>
          <p className="shelf-tally">
            <span>{t.heard} heard</span> · {t.ready} of {book.chapters} ready · {t.totalMin} min
          </p>
        </div>
      </header>
      <div className="shelf-bar" aria-hidden="true">
        <i style={{ width: `${(t.heard / book.chapters) * 100}%` }} />
        <b style={{ width: `${(t.ready / book.chapters) * 100}%` }} />
      </div>

      {freeNote ? <p className="shelf-free-note">The chapters marked with a gold dot are free to hear: Psalms {FREE_PSALMS.join(", ")}.</p> : null}

      {storyGroups(book).map((g) => {
        const nums = Array.from({ length: g.to - g.from + 1 }, (_, i) => g.from + i);
        const selInGroup = selected !== null && selected >= g.from && selected <= g.to;
        // The card opens under the tapped chapter's own row (the grid is always ROW tiles wide), so Play is right where the finger is.
        const rowEnd = selInGroup ? Math.min(g.to, g.from + Math.ceil((selected! - g.from + 1) / ROW) * ROW - 1) : null;
        return (
          <div key={g.title} className="shelf-group">
            <h4>
              {g.title} <span>{g.from === g.to ? g.from : `${g.from}–${g.to}`}</span>
            </h4>
            <ol className="shelf-grid">
              {nums.map((n) => {
                const slug = `${book.slug}-${n}`;
                const c = bySlug.get(slug);
                const p = progress[slug];
                const state = stateOf(Boolean(c), p);
                const fraction = state === "started" && c ? Math.min(1, (p!.verse - 1) / c.verses.length) : 0;
                const label = [
                  `${book.name} ${n}`,
                  c?.title,
                  state === "heard" ? "heard" : state === "started" ? `stopped at verse ${p!.verse}` : state === "unrecorded" ? "not recorded yet" : null,
                  slug === tonightSlug ? "up next" : null,
                ]
                  .filter(Boolean)
                  .join(", ");
                return (
                  <Fragment key={n}>
                    <li>
                      <button
                        type="button"
                        className={`shelf-tile is-${state}${slug === tonightSlug ? " is-tonight" : ""}${selected === n ? " is-selected" : ""}${freeHere(n) ? " is-free" : ""}`}
                        aria-label={freeHere(n) ? `${label}, free` : label}
                        aria-pressed={selected === n}
                        aria-controls={selected === n ? STRIP_ID : undefined}
                        onClick={() => setSelected(selected === n ? null : n)}
                      >
                        {state === "heard" ? (
                          <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" className="shelf-tick">
                            <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : null}
                        <span>{n}</span>
                        {state === "started" ? <i className="shelf-arc" style={{ width: `${Math.max(12, fraction * 100)}%` }} /> : null}
                      </button>
                    </li>
                    {n === rowEnd ? (
                      <li className="shelf-strip-row" id={STRIP_ID}>
                        <ChapterStrip
                          key={selected}
                          bookName={book.name}
                          number={selected!}
                          chapter={sel}
                          progress={sel ? progress[sel.slug] : undefined}
                          minutes={sel ? minutes(sel.slug) : 0}
                          onPlay={(verse) => sel && s.open(sel, { mode, verse })}
                        />
                      </li>
                    ) : null}
                  </Fragment>
                );
              })}
            </ol>
          </div>
        );
      })}
    </section>
  );
}

/** A story series opened: its episodes in order, each with where the listener stopped and Play. */
function SeriesShelf({ series, premium, onBack }: { series: StorySeries; premium: boolean; onBack: () => void }) {
  const s = useSleepAudio();
  const progress = useReadingProgress();
  const episodes = STORY_CHAPTERS.filter((c) => c.book === series.name);
  const totalMin = Math.round(episodes.reduce((n, c) => n + (STORY_SECONDS[c.slug] ?? 0), 0) / 60);
  const heard = episodes.filter((c) => progress[c.slug]?.done && !(progress[c.slug].verse > 1)).length;
  return (
    <section className="shelf" aria-label={series.name}>
      <button type="button" className="shelf-back" onClick={onBack}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        All books
      </button>
      <header className="shelf-head">
        <Cover book={series} large locked={Boolean(series.premium) && !premium} />
        <div>
          <h3>{series.name}</h3>
          <p>
            {series.section} · {series.narrator}
          </p>
          <p className="shelf-tally">
            <span>{heard} heard</span> · {episodes.length} stories · {totalMin} min
            {series.premium && !premium ? " · Premium" : ""}
          </p>
        </div>
      </header>
      <ol className="shelf-stories">
        {episodes.map((c) => {
          const p = progress[c.slug];
          const started = p && p.verse > 1;
          const minutes = Math.max(1, Math.round((STORY_SECONDS[c.slug] ?? 0) / 60));
          return (
            <li key={c.slug} className="shelf-strip">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.verses[0].image} alt="" />
              <div className="shelf-strip-text">
                <strong>{c.title}</strong>
                <small>
                  {minutes} min{started ? " · started" : p?.done ? " · heard" : ""}
                </small>
              </div>
              <button
                type="button"
                className="shelf-play"
                aria-label={`${started ? "Continue" : "Play"} ${c.title}`}
                onClick={() => s.open(c, { mode: "sleep", verse: started ? p.verse : 1 })}
              >
                <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
                  <path d="M8.5 5.2 L19 12 L8.5 18.8 Z" fill="currentColor" />
                </svg>
                {started ? "Continue" : p?.done ? "Again" : "Play"}
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** What a chapter is and where the reader stopped, with Play. */
function ChapterStrip({
  bookName,
  number,
  chapter,
  progress,
  minutes,
  onPlay,
}: {
  bookName: string;
  number: number;
  chapter?: SleepChapter;
  progress?: ChapterProgress;
  minutes: number;
  onPlay: (verse: number) => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const play = useRef<HTMLButtonElement>(null);
  // Bring the card on screen only as far as needed (scroll-margin keeps it clear of the bars), and put focus on Play.
  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    root.current?.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    play.current?.focus({ preventScroll: true });
  }, []);

  if (!chapter) {
    return (
      <div ref={root} className="shelf-strip is-empty" role="status">
        <p>
          <strong>
            {bookName} {number}
          </strong>
          Not recorded yet. New chapters arrive in order, a few at a time.
        </p>
      </div>
    );
  }
  const started = progress && progress.verse > 1;
  return (
    <div ref={root} className="shelf-strip" role="status">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={chapter.verses[0].image} alt="" />
      <div className="shelf-strip-text">
        <strong>
          {chapter.book} {chapter.chapter} · {chapter.title}
        </strong>
        <small>
          {minutes} min · {chapter.verses.length} verses
          {started ? ` · stopped at verse ${progress!.verse}` : progress?.done ? " · heard" : ""}
        </small>
      </div>
      <button ref={play} type="button" className="shelf-play" onClick={() => onPlay(started ? progress!.verse : 1)}>
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
          <path d="M8.5 5.2 L19 12 L8.5 18.8 Z" fill="currentColor" />
        </svg>
        {started ? `Verse ${progress!.verse}` : progress?.done ? "Again" : "Play"}
      </button>
    </div>
  );
}

/** A book's cover tile; the padlock shows only to someone the book is locked for. */
function Cover({ book, large = false, locked }: { book: ComingSoonShelf; large?: boolean; locked: boolean }) {
  return (
    <span
      className={`shelf-cover${large ? " is-large" : ""}`}
      style={{ background: `linear-gradient(160deg, ${book.cover[0]}, ${book.cover[1]})` }}
      aria-hidden="true"
    >
      {book.abbr}
      {locked ? (
        <span className="shelf-cover-lock">
          <Padlock />
        </span>
      ) : null}
    </span>
  );
}

function Padlock() {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true" className="shelf-lock">
      <rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
