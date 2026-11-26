import { NextRequest } from "next/server";
import { buildIssue, nextIssueDate, renderIssueHtml } from "@/lib/newsletter/issue";
import { addConfirmed, createBroadcast, kitConfigured } from "@/lib/newsletter/kit";
import { getAdminSupabase } from "@/lib/supabase/server";

/**
 * Weekly newsletter job, run by Vercel Cron on Saturday (vercel.json). It builds the
 * coming Sunday's issue and creates it in Kit, once per issue (newsletter_issues).
 *
 * The first NEWSLETTER_DRAFT_ISSUES issues (default 3) are saved in Kit as drafts for
 * you to read and send; after that each issue is scheduled for Sunday at
 * NEWSLETTER_SEND_HOUR_UTC (default 12:00 UTC = 7 am ET, 5:30 pm IST).
 *
 * Manual run: GET /api/newsletter/send with "Authorization: Bearer $CRON_SECRET".
 * Add ?date=YYYY-MM-DD for a given Sunday, ?dry=1 to see the issue without creating it.
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const date = url.searchParams.get("date") ?? nextIssueDate();
  const issue = buildIssue(date);
  if (!issue) return Response.json({ error: `${date} is not an issue date` }, { status: 400 });
  if (url.searchParams.get("dry")) return Response.json({ issue });

  if (!kitConfigured()) return Response.json({ error: "Kit is not configured" }, { status: 503 });

  const db = getAdminSupabase();
  const synced = await syncAccountOptIns(db);

  const { data: existing, error: readError } = await db
    .from("newsletter_issues")
    .select("issue_date, kit_broadcast_id, status")
    .eq("issue_date", date)
    .maybeSingle();
  if (readError) return Response.json({ error: readError.message }, { status: 500 });
  if (existing) return Response.json({ skipped: "already created", existing, synced });

  const { count, error: countError } = await db.from("newsletter_issues").select("issue_date", { count: "exact", head: true });
  if (countError) return Response.json({ error: countError.message }, { status: 500 });
  const draftIssues = Number(process.env.NEWSLETTER_DRAFT_ISSUES ?? 3);
  const asDraft = (count ?? 0) < draftIssues;
  const hour = Number(process.env.NEWSLETTER_SEND_HOUR_UTC ?? 12);
  const sendAt = asDraft ? null : `${date}T${String(hour).padStart(2, "0")}:00:00Z`;

  const broadcast = await createBroadcast({
    subject: issue.subject,
    previewText: issue.previewText,
    content: renderIssueHtml(issue),
    description: `Lampstand weekly · issue ${issue.number} · ${date}`,
    sendAt,
  });

  const row = {
    issue_date: date,
    issue_number: issue.number,
    subject: issue.subject,
    kit_broadcast_id: broadcast.id,
    status: asDraft ? "draft" : "scheduled",
    send_at: sendAt,
  };
  const { error } = await db.from("newsletter_issues").insert(row);
  if (error) console.error("[newsletter] created in Kit but not recorded:", error);
  return Response.json({ created: row, synced });
}

/** Copy accounts that opted in at sign-up (profiles.newsletter) to Kit, once each. */
async function syncAccountOptIns(db: ReturnType<typeof getAdminSupabase>): Promise<number> {
  const { data, error } = await db
    .from("profiles")
    .select("id, email")
    .eq("newsletter", true)
    .is("newsletter_synced_at", null)
    .not("email", "is", null)
    .limit(40); // two Kit calls each, inside the 120-a-minute limit
  if (error) {
    console.error("[newsletter] could not read opt-ins:", error);
    return 0;
  }
  let n = 0;
  for (const row of data ?? []) {
    try {
      await addConfirmed(String(row.email).toLowerCase(), "account");
      await db.from("profiles").update({ newsletter_synced_at: new Date().toISOString() }).eq("id", row.id);
      n++;
    } catch (e) {
      console.warn("[newsletter] opt-in sync failed for a profile:", e);
    }
  }
  return n;
}
