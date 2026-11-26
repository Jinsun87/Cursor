/**
 * The Lampstand weekly newsletter, built from what the app already has: no new writing,
 * no new recordings. Each Sunday's issue is decided by its date alone, so the email sent
 * through Kit and the archive page at /newsletter/<date> always match.
 *
 *   1. Verse for the week (exact BSB text, from the "Verse for today" pool)
 *   2. Chapter of the week from Sleep, with its painting and opening lines
 *   3. Story of the week (Women of the Bible / Bedtime Bible Stories)
 *   4. One tip for using Lampstand
 */
import { SLEEP_CHAPTERS } from "@/lib/sleep/chapters";
import { STORY_CHAPTERS, STORY_SECONDS } from "@/lib/stories/chapters";
import { isFreeChapter, isPremiumBook } from "@/lib/sleep/access";
import { dailyVersePool, pickDailyVerse, type DailyVerse } from "@/lib/verse-of-day";
import { CANONICAL_ORIGIN } from "@/lib/site";

/** Issue 1 goes out on this Sunday; every Sunday after is the next issue. */
export const FIRST_ISSUE_DATE = "2026-11-29";
const DAY = 86_400_000;
const LAMP_VERSE: DailyVerse = { reference: "Psalm 119:105", text: "Your word is a lamp to my feet and a light to my path." };

export type NewsletterIssue = {
  number: number;
  /** The Sunday it is sent, YYYY-MM-DD. */
  date: string;
  subject: string;
  previewText: string;
  verse: DailyVerse;
  chapter: { title: string; label: string; excerpt: string; image: string; free: boolean };
  story: { title: string; series: string; minutes: number; teaser: string; image: string };
  tip: { title: string; text: string; path: string; cta: string };
};

const TIPS: NewsletterIssue["tip"][] = [
  {
    title: "Two ways to hear each chapter",
    text: "Walk reads the chapter briskly for the daytime. Sleep reads the same chapter slowly and softly, for the end of the day.",
    path: "/?tab=walk",
    cta: "Open Walk",
  },
  {
    title: "Put Lampstand on your home screen",
    text: "It opens like an app, with no app store needed. It takes about 30 seconds on iPhone or Android.",
    path: "/install",
    cta: "See how",
  },
  {
    title: "A reading plan at your own pace",
    text: "The Bible in a year, the New Testament in 90 days, the Gospels or the Psalms. Pick a pace and read a little each day, free.",
    path: "/plan",
    cta: "Build a plan",
  },
  {
    title: "When you need a moment of calm",
    text: "Choose how you feel, anxious, sad, afraid or awake at night, and Calm offers a short prayer, a breathing minute or a line to say aloud.",
    path: "/?tab=calm",
    cta: "Try Calm",
  },
  {
    title: "Bible words, explained",
    text: "What does “selah” mean? Why “LORD” in capitals? Short pages answer these questions, with the verses read aloud.",
    path: "/bible-words",
    cta: "Browse the words",
  },
  {
    title: "A quiz a day",
    text: "Ten new Scripture questions every day, with a short fact after each answer.",
    path: "/daily",
    cta: "Today’s quiz",
  },
];

/** YYYY-MM-DD of a Date in UTC. */
function ymd(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** The Sunday on or after `now` (UTC). The send job runs on Saturday for the next morning. */
export function nextIssueDate(now = new Date()): string {
  const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  d.setUTCDate(d.getUTCDate() + ((7 - d.getUTCDay()) % 7));
  return ymd(d);
}

/** Issue number for a Sunday, or null if the date is not an issue date. */
export function issueNumber(date: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const t = Date.parse(`${date}T00:00:00Z`);
  const first = Date.parse(`${FIRST_ISSUE_DATE}T00:00:00Z`);
  if (Number.isNaN(t) || t < first) return null;
  const days = Math.round((t - first) / DAY);
  return days % 7 === 0 ? days / 7 + 1 : null;
}

/** Issue dates up to and including `until`, newest first. */
export function issueDatesUntil(until = new Date()): string[] {
  const out: string[] = [];
  const end = Date.parse(`${ymd(until)}T00:00:00Z`);
  for (let t = Date.parse(`${FIRST_ISSUE_DATE}T00:00:00Z`); t <= end; t += 7 * DAY) out.push(ymd(new Date(t)));
  return out.reverse();
}

/** Strip a Psalm's superscription ("A Psalm of David.") from its first line. */
function plainVerse(text: string): string {
  let t = text;
  for (let prev = ""; prev !== t; ) {
    prev = t;
    t = t.replace(/^(A Psalm|A Song|A Maskil|A Miktam|A Prayer|For the choirmaster|Of David|According to)[^.]*\.\s*/, "");
  }
  return t;
}

/** First verses of a chapter, cut at a sentence end near `max` characters. */
function excerpt(verses: { text: string }[], max = 320): string {
  let out = "";
  for (const v of verses) {
    const t = plainVerse(v.text).trim();
    if (!t) continue;
    if (out && out.length + t.length > max) break;
    out = out ? `${out} ${t}` : t;
    if (out.length > max * 0.6) break;
  }
  if (out.length > max) out = `${out.slice(0, max).replace(/\s+\S*$/, "")}…`;
  return out;
}

function chapterLabel(book: string, chapter: number): string {
  return `${book === "Psalm" ? "Psalm" : book} ${chapter}`;
}

/** Spread picks over the catalogue so neighbouring weeks feel different. */
function pick<T>(list: T[], n: number, stride: number): T {
  return list[(((n - 1) * stride) % list.length + list.length) % list.length];
}

export function buildIssue(date: string): NewsletterIssue | null {
  const number = issueNumber(date);
  if (!number) return null;

  // Issue 1 opens with the verse the app is named for.
  const verse = number === 1 ? LAMP_VERSE : pickDailyVerse(dailyVersePool(), new Date(`${date}T12:00:00Z`)) ?? LAMP_VERSE;

  const chapters = SLEEP_CHAPTERS.filter((c) => c.kind !== "story" && c.verses.length > 1);
  const ch = pick(chapters, number, 53);
  const chapter = {
    title: ch.title,
    label: chapterLabel(ch.book, ch.chapter),
    excerpt: excerpt(ch.verses),
    image: ch.verses[0].image,
    free: !isPremiumBook(ch.book) || isFreeChapter(ch.book, ch.chapter),
  };

  const st = pick(STORY_CHAPTERS, number, 5);
  const firstScene = st.verses.find((v) => v.heading && !/settling/i.test(v.heading)) ?? st.verses[1] ?? st.verses[0];
  const story = {
    title: st.title,
    series: st.book,
    minutes: Math.round((STORY_SECONDS[st.slug] ?? 900) / 60),
    teaser: excerpt([firstScene], 260),
    image: firstScene.image,
  };

  const tip = pick(TIPS, number, 1);

  return {
    number,
    date,
    subject: `This week: ${chapter.title}`,
    previewText: `${verse.text} (${verse.reference})`.slice(0, 140),
    verse,
    chapter,
    story,
    tip,
  };
}

/* ------------------------------------------------------------------ HTML */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function link(path: string, issue: NewsletterIssue, content: string): string {
  const url = new URL(path, CANONICAL_ORIGIN);
  url.searchParams.set("utm_source", "newsletter");
  url.searchParams.set("utm_medium", "email");
  url.searchParams.set("utm_campaign", `issue-${issue.number}`);
  url.searchParams.set("utm_content", content);
  return esc(url.toString());
}

const abs = (path: string) => esc(new URL(path, CANONICAL_ORIGIN).toString());

const C = { ink: "#2b2418", muted: "#6f6453", gold: "#a5791f", line: "#e7dcc6", card: "#fbf7ef" };
const font = "Georgia, 'Times New Roman', serif";
const sans = "-apple-system, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

function heading(kicker: string, title: string): string {
  return (
    `<p style="margin:0 0 4px;font:600 12px/1.4 ${sans};letter-spacing:.08em;text-transform:uppercase;color:${C.gold}">${esc(kicker)}</p>` +
    `<h2 style="margin:0 0 12px;font:400 24px/1.25 ${font};color:${C.ink}">${esc(title)}</h2>`
  );
}

function button(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;margin-top:14px;padding:11px 20px;border-radius:999px;background:${C.gold};color:#fff;font:600 15px/1 ${sans};text-decoration:none">${esc(label)}</a>`;
}

function image(src: string, alt: string, href: string): string {
  return `<a href="${href}"><img src="${abs(src)}" alt="${esc(alt)}" width="560" style="display:block;width:100%;max-width:560px;height:auto;border-radius:10px;border:0" /></a>`;
}

const p = (text: string) => `<p style="margin:0;font:400 17px/1.6 ${font};color:${C.ink}">${text}</p>`;
const section = (inner: string) => `<tr><td style="padding:28px 0;border-top:1px solid ${C.line}">${inner}</td></tr>`;

/**
 * The issue's body HTML. Kit wraps it in the account's email template, which adds the
 * unsubscribe link and postal address; the archive page shows it as it is.
 */
export function renderIssueHtml(issue: NewsletterIssue): string {
  const { verse, chapter, story, tip } = issue;
  const sleepHref = link("/?tab=sleep", issue, "chapter");
  const storyHref = link("/?tab=sleep", issue, "story");
  const tipHref = link(tip.path, issue, "tip");
  const webHref = link(`/newsletter/${issue.date}`, issue, "web");

  return [
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;border-collapse:collapse">`,
    `<tr><td style="padding:0 0 20px">`,
    `<p style="margin:0;font:400 13px/1.5 ${sans};color:${C.muted}">Lampstand · Issue ${issue.number} · <a href="${webHref}" style="color:${C.muted}">read on the web</a></p>`,
    `</td></tr>`,
    // 1. Verse
    `<tr><td style="padding:24px 26px;background:${C.card};border-radius:12px">`,
    `<p style="margin:0 0 10px;font:600 12px/1.4 ${sans};letter-spacing:.08em;text-transform:uppercase;color:${C.gold}">A word for your week</p>`,
    `<p style="margin:0;font:italic 400 22px/1.45 ${font};color:${C.ink}">“${esc(verse.text)}”</p>`,
    `<p style="margin:10px 0 0;font:400 15px/1.4 ${sans};color:${C.muted}">${esc(verse.reference)}</p>`,
    `</td></tr>`,
    `<tr><td style="height:12px"></td></tr>`,
    // 2. Chapter
    section(
      heading(`Chapter of the week · ${chapter.label}`, chapter.title) +
        image(chapter.image, chapter.title, sleepHref) +
        `<div style="height:14px"></div>` +
        p(esc(chapter.excerpt)) +
        `<p style="margin:10px 0 0;font:400 15px/1.5 ${sans};color:${C.muted}">Hear the whole chapter read softly in Sleep${chapter.free ? ". It’s free to listen" : ", part of Lampstand Premium (7 days free)"}.</p>` +
        button(sleepHref, `Listen to ${chapter.label}`),
    ),
    // 3. Story
    section(
      heading(`Story of the week · ${story.series}`, story.title) +
        image(story.image, story.title, storyHref) +
        `<div style="height:14px"></div>` +
        p(esc(story.teaser)) +
        `<p style="margin:10px 0 0;font:400 15px/1.5 ${sans};color:${C.muted}">A ${story.minutes}-minute retelling to fall asleep to. Part of Lampstand Premium.</p>` +
        button(storyHref, "Play the story"),
    ),
    // 4. Tip
    section(heading("A Lampstand tip", tip.title) + p(esc(tip.text)) + button(tipHref, tip.cta)),
    `<tr><td style="padding:24px 0 0;border-top:1px solid ${C.line}">`,
    `<p style="margin:0;font:400 15px/1.6 ${font};color:${C.ink}">Reply to this email any time. We read every reply, and if you send a prayer request, we will pray for you.</p>`,
    `<p style="margin:14px 0 0;font:400 13px/1.5 ${sans};color:${C.muted}">Scripture quotations are from the Berean Standard Bible (BSB), public domain.</p>`,
    `</td></tr>`,
    `</table>`,
  ].join("");
}
