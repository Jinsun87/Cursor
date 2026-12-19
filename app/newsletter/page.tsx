import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";
import { buildIssue, FIRST_ISSUE_DATE, issueDatesUntil, renderIssueHtml } from "@/lib/newsletter/issue";
import { ListenSample } from "@/components/newsletter/ListenSample";

export const metadata: Metadata = pageMetadata({
  title: "The Lampstand Weekly: a free Sunday Bible email for restless nights",
  description:
    "A free Sunday email: a verse for your week, a chapter of the Bible read softly for sleep, and a Bible story to drift off to. Hear Psalm 23 right on the page.",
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

  const sample = past[0] ?? buildIssue(FIRST_ISSUE_DATE);

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 md:py-12">
      <p className="text-sm font-semibold uppercase tracking-wider" style={{ color: "var(--gold)" }}>
        The Lampstand Weekly · free every Sunday
      </p>
      <h1 className="mt-2 font-display text-4xl leading-tight md:text-5xl">A quiet Sunday email for anxious days and restless nights</h1>
      <p className="mt-4 text-lg leading-relaxed" style={{ color: "var(--muted)" }}>
        A verse to carry through the week, a chapter of the Bible read softly for sleep, and a Bible story to drift off to. One
        email, once a week. Unsubscribe any time.
      </p>

      <div className="mt-7">
        <NewsletterSignup source="newsletter-page" cta="Send me Sunday’s email" />
        <p className="mt-3 text-xs" style={{ color: "var(--muted)" }}>
          Free. We use Kit to send it, and your email is used only for this newsletter. See our{" "}
          <Link href="/privacy" className="underline underline-offset-2">
            privacy policy
          </Link>
          .
        </p>
      </div>

      <div className="mt-8">
        <ListenSample />
      </div>

      {sample ? (
        <section className="mt-12" aria-labelledby="sample-heading">
          <h2 id="sample-heading" className="font-display text-2xl">
            Here&rsquo;s a recent issue
          </h2>
          <div className="relative mt-4 max-h-[560px] overflow-hidden rounded-2xl" style={{ background: "#fffdf8" }}>
            <div className="p-5 sm:p-8" dangerouslySetInnerHTML={{ __html: renderIssueHtml(sample) }} />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 h-40"
              style={{ background: "linear-gradient(rgba(255,253,248,0), #fffdf8 75%)" }}
            />
            {past[0] ? (
              <Link
                href={`/newsletter/${sample.date}`}
                className="absolute bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-5 py-2 text-sm font-semibold text-white"
                style={{ background: "var(--gold)" }}
              >
                Read the whole issue
              </Link>
            ) : null}
          </div>
          <div className="mt-6">
            <NewsletterSignup source="newsletter-page" cta="Get the next one" />
          </div>
        </section>
      ) : null}

      <h2 className="mt-14 font-display text-2xl">What&rsquo;s inside every issue</h2>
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
