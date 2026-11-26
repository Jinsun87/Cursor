import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { pageMetadata } from "@/lib/seo";
import { NewsletterSignup } from "@/components/newsletter/NewsletterSignup";
import { buildIssue, nextIssueDate, renderIssueHtml } from "@/lib/newsletter/issue";

type Params = { params: Promise<{ date: string }> };

export const revalidate = 3600;

/** Issues are public from their Sunday on; /newsletter/preview?date= shows upcoming ones. */
function publicIssue(date: string) {
  const issue = buildIssue(date);
  if (!issue || date > nextIssueDate(new Date(Date.now() - 6 * 86_400_000))) return null;
  return issue;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { date } = await params;
  const issue = publicIssue(date);
  if (!issue) return {};
  return pageMetadata({
    title: `${issue.subject} · Lampstand Weekly #${issue.number}`,
    description: issue.previewText,
    path: `/newsletter/${date}`,
  });
}

export default async function IssuePage({ params }: Params) {
  const { date } = await params;
  const issue = publicIssue(date);
  if (!issue) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <Link href="/newsletter" className="text-sm underline underline-offset-2" style={{ color: "var(--muted)" }}>
        ← The Lampstand Weekly
      </Link>
      <h1 className="mt-4 font-display text-3xl leading-tight md:text-4xl">{issue.subject}</h1>
      {/* The same HTML as the email, on a paper-coloured card so it reads the same in dark mode. */}
      <div className="mt-6 rounded-2xl p-5 sm:p-8" style={{ background: "#fffdf8" }} dangerouslySetInnerHTML={{ __html: renderIssueHtml(issue) }} />
      <div className="mt-10 rounded-2xl border p-6" style={{ borderColor: "var(--line)", background: "var(--canvas-2)" }}>
        <p className="font-display text-xl">Get the next issue on Sunday</p>
        <p className="mb-4 mt-1 text-sm" style={{ color: "var(--muted)" }}>
          Free, one email a week.
        </p>
        <NewsletterSignup source="issue" />
      </div>
    </div>
  );
}
