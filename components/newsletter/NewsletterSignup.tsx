"use client";

import { useId, useState } from "react";
import { trackEvent } from "@/lib/analytics";

type Props = {
  /** Where the form sits, recorded as a Kit tag (source:<source>). */
  source: "newsletter-page" | "footer" | "welcome" | "profile" | "sleep" | "issue";
  /** Pre-filled address, e.g. the signed-in reader's. */
  defaultEmail?: string;
  compact?: boolean;
  /** Button text. */
  cta?: string;
};

/** Email sign-up for the weekly Lampstand newsletter. Kit sends the confirmation email. */
export function NewsletterSignup({ source, defaultEmail = "", compact = false, cta = "Send me the newsletter" }: Props) {
  const inputId = useId();
  const [email, setEmail] = useState(defaultEmail);
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [error, setError] = useState("");
  const [mustConfirm, setMustConfirm] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/newsletter/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source, website }),
      });
      const body = (await res.json().catch(() => ({}))) as { error?: string; confirm?: boolean };
      if (!res.ok) throw new Error(body.error ?? "Something went wrong. Please try again.");
      setMustConfirm(Boolean(body.confirm));
      setState("done");
      try {
        trackEvent("newsletter_signup", { source });
      } catch {
        /* analytics is optional */
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div role="status" className={compact ? "text-sm" : "rounded-2xl border p-5"} style={{ borderColor: "var(--line)" }}>
        <p className="font-semibold" style={{ color: "var(--gold)" }}>
          {mustConfirm ? "Almost there. Please check your inbox." : "You’re in. Thank you."}
        </p>
        <p className="mt-1 text-sm" style={{ color: "var(--muted)" }}>
          {mustConfirm
            ? `We sent a confirmation email to ${email}. Click the button in it and the first issue arrives on Sunday.`
            : `A welcome email is on its way to ${email}, and your first issue arrives on Sunday. If you don’t see it, check your spam folder.`}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className={compact ? "flex flex-col gap-2" : "flex flex-col gap-3 sm:flex-row"} noValidate>
      <label className="sr-only" htmlFor={inputId}>
        Email address
      </label>
      <input
        id={inputId}
        type="email"
        required
        autoComplete="email"
        inputMode="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="min-h-11 flex-1 rounded-full border bg-transparent px-4 text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--gold)]"
        style={{ borderColor: "var(--line)" }}
      />
      {/* Honeypot, hidden from people. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        className="hidden"
        aria-hidden="true"
      />
      <button
        type="submit"
        disabled={state === "sending" || !email}
        className="min-h-11 rounded-full px-5 font-semibold text-white transition-opacity disabled:opacity-60"
        style={{ background: "var(--gold)" }}
      >
        {state === "sending" ? "Signing you up…" : cta}
      </button>
      {state === "error" ? (
        <p role="alert" className="text-sm text-red-500 sm:basis-full">
          {error}
        </p>
      ) : null}
    </form>
  );
}
