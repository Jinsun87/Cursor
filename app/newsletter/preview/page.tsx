import type { Metadata } from "next";
import Link from "next/link";
import { pageMetadata } from "@/lib/seo";
import { buildIssue, nextIssueDate, renderIssueHtml } from "@/lib/newsletter/issue";

export const metadata: Metadata = pageMetadata({
  title: "Newsletter preview",
  path: "/newsletter/preview",
  noindex: true,
});

export const dynamic = "force-dynamic";

/** The next few issues, exactly as the weekly job will create them in Kit. */
export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date: asked } = await searchParams;
  const first = nextIssueDate();
  const upcoming = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(`${first}T00:00:00Z`);
    d.setUTCDate(d.getUTCDate() + 7 * i);
    return buildIssue(d.toISOString().slice(0, 10));
  }).filter((i) => i !== null);
  const issue = (asked && buildIssue(asked)) || upcoming[0];

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-3xl">Newsletter preview</h1>
      <nav className="mt-4 flex flex-wrap gap-2 text-sm">
        {upcoming.map((u) => (
          <Link
            key={u.date}
            href={`/newsletter/preview?date=${u.date}`}
            className="rounded-full border px-3 py-1"
            style={{ borderColor: u.date === issue?.date ? "var(--gold)" : "var(--line)" }}
          >
            #{u.number} · {u.date}
          </Link>
        ))}
      </nav>
      {issue ? (
        <>
          <dl className="mt-6 text-sm">
            <dt className="font-semibold">Subject</dt>
            <dd className="mb-2">{issue.subject}</dd>
            <dt className="font-semibold">Preview text</dt>
            <dd>{issue.previewText}</dd>
          </dl>
          <div className="mt-6 rounded-2xl p-5 sm:p-8" style={{ background: "#fffdf8" }} dangerouslySetInnerHTML={{ __html: renderIssueHtml(issue) }} />
        </>
      ) : (
        <p className="mt-6">That date is not an issue date (issues go out on Sundays from 29 November 2026).</p>
      )}
    </div>
  );
}
