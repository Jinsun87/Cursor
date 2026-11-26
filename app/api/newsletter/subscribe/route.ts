import { NextRequest } from "next/server";
import { doubleOptIn, kitConfigured, subscribe } from "@/lib/newsletter/kit";

// Newsletter sign-up from any of the site's forms (components/newsletter/NewsletterSignup.tsx).
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SOURCES = new Set(["newsletter-page", "footer", "welcome", "profile", "sleep", "issue"]);

export async function POST(request: NextRequest) {
  let body: { email?: unknown; firstName?: unknown; source?: unknown; website?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Bad request" }, { status: 400 });
  }
  // Honeypot: a hidden field people never fill in.
  if (typeof body.website === "string" && body.website.trim()) return Response.json({ ok: true, confirm: false });

  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if (!EMAIL.test(email) || email.length > 254) {
    return Response.json({ error: "Please enter a valid email address." }, { status: 400 });
  }
  const firstName = typeof body.firstName === "string" ? body.firstName.trim().slice(0, 60) : undefined;
  const source = typeof body.source === "string" && SOURCES.has(body.source) ? body.source : "newsletter-page";

  if (!kitConfigured()) {
    console.warn("[newsletter] Kit is not configured; sign-up not saved");
    return Response.json({ error: "Sign-ups open soon. Please try again in a day or two." }, { status: 503 });
  }
  try {
    await subscribe(email, { firstName, source, referrer: request.headers.get("referer") ?? undefined });
    return Response.json({ ok: true, confirm: doubleOptIn() });
  } catch (error) {
    console.error("[newsletter] subscribe failed:", error);
    return Response.json({ error: "Something went wrong. Please try again." }, { status: 502 });
  }
}
