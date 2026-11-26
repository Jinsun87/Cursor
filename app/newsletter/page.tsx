import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";
import { buildIssue, issueDatesUntil } from "@/lib/newsletter/issue";

export const metadata: Metadata = pageMetadata({
  title: "The Lampstand Weekly: a free Bible newsletter",
  description:
    "One email every Sunday: a verse for your week, a chapter to hear read softly, a Bible story to fall asleep to, and a tip for your Bible habit. Free.",
  path: "/newsletter",
});

// Past issues appear here on their Sunday.
export const revalidate = 3600;

const INSIDE = [
  { title: "A word for your week", text: "One verse to carry from Sunday to Sunday, word for word from the Berean Standard Bible." },
  { title: "Chapter of the week", text: "A chapter with its painting and opening lines, and a link to hear it read softly at night." },
  { title: "Story of the week", text: "A gentle retelling from Women of the Bible or Bedtime Bible Stories." },
  { title: "One small tip", text: "A way to make Scripture part of your day, using Lampstand." },
];

const fmt = (date: string) =>
  new Date(`${date}T12:00:00Z`).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

export default function NewsletterPage() {
  const past = issueDatesUntil().map((d) => buildIssue(d)).filter((i) => i !== null);

  return (
    <div className="mx-auto max-w-2xl px-4 py-12">
      <p className="text-sm font-semibold uppercase tracking-wider" style={{ color: "var(--gold)" }}>
        Free · every Sunday
      </p>
      <h1 className="mt-2 font-display text-4xl leading-tight md:text-5xl">The Lampstand Weekly</h1>
      <p className="mt-4 text-lg leading-relaxed" style={{ color: "var(--muted)" }}>
        One short email on Sunday morning, to help you stay with Scripture through the week. No noise, and you can unsubscribe any
        time.
      </p>

      <div className="mt-8">
        <NewsletterSignup source="newsletter-page" />
        <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>
          We use Kit to send the newsletter. Your email is used only for this newsletter. See our{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            privacy policy
          </Link>
          .
        </p>
      </div>

      <h2 className="mt-14 font-display text-2xl">What&rsquo;s inside each issue</h2>
      <ul className="mt-5 grid gap-4 sm:grid-cols-2">
        {INSIDE.map((item) => (
          <li key={item.title} className="rounded-2xl border p-5" style={{ borderColor: "var(--line)", background: "var(--canvas-2)" }}>
            <p className="font-semibold" style={{ color: "var(--gold)" }}>
              {item.title}
            </p>
            <p className="mt-1 text-sm leading-relaxed" style={{ color: "var(--muted)" }}>
              {item.text}
            </p>
          </li>
        ))}
      </ul>

      {past.length ? (
        <>
          <h2 className="mt-14 font-display text-2xl">Past issues</h2>
          <ul className="mt-4 divide-y" style={{ borderColor: "var(--line)" }}>
            {past.map((issue) => (
              <li key={issue.date} className="py-3">
                <Link href={`/newsletter/${issue.date}`} className="group block">
                  <span className="text-sm" style={{ color: "var(--muted)" }}>
                    Issue {issue.number} · {fmt(issue.date)}
                  </span>
                  <span className="block text-[var(--ink)] group-hover:text-[var(--gold)]">{issue.subject}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
