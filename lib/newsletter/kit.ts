/**
 * Kit (kit.com) API v4, server-only. Kit holds the newsletter list: confirmations,
 * unsubscribes and sending all happen there. Env:
 *   KIT_API_KEY   V4 API key (Kit → Settings → Developer)
 *   KIT_FORM_ID   the "Lampstand newsletter" form (its subscription starts the welcome sequence)
 *   NEWSLETTER_DOUBLE_OPT_IN=1  optional: ask new readers to confirm first (also switch the
 *                 form's "Send incentive email" on in Kit). Off by default: single opt-in.
 */
export const doubleOptIn = () => process.env.NEWSLETTER_DOUBLE_OPT_IN === "1";
const BASE = "https://api.kit.com/v4";

export function kitConfigured(): boolean {
  return Boolean(process.env.KIT_API_KEY?.trim() && process.env.KIT_FORM_ID?.trim());
}

async function kit<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const key = process.env.KIT_API_KEY?.trim();
  if (!key) throw new Error("KIT_API_KEY is not set");
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(`${BASE}${path}`, {
      method: init.method ?? "GET",
      headers: { "X-Kit-Api-Key": key, "Content-Type": "application/json", Accept: "application/json" },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
      cache: "no-store",
    });
    // 120 requests a minute per key; Kit answers 429 "Retry later" with no Retry-After.
    if (res.status === 429 && attempt < 2) {
      await new Promise((r) => setTimeout(r, 2000 * (attempt + 1)));
      continue;
    }
    const text = await res.text();
    if (!res.ok) throw new Error(`Kit ${init.method ?? "GET"} ${path} → ${res.status}: ${text.slice(0, 300)}`);
    return (text ? JSON.parse(text) : {}) as T;
  }
}

type Subscriber = { id: number; email_address: string; state: string };

/**
 * Add a reader to the newsletter: create them (active, or inactive under double opt-in)
 * and add them to the form, which starts Kit's welcome sequence. Someone already on the
 * list keeps their state; Kit does not change state on an existing subscriber.
 */
export async function subscribe(email: string, opts: { firstName?: string; source: string; referrer?: string }) {
  const formId = process.env.KIT_FORM_ID?.trim();
  if (!formId) throw new Error("KIT_FORM_ID is not set");
  const { subscriber } = await kit<{ subscriber: Subscriber }>("/subscribers", {
    method: "POST",
    body: { email_address: email, first_name: opts.firstName || null, state: doubleOptIn() ? "inactive" : "active" },
  });
  await kit(`/forms/${formId}/subscribers`, {
    method: "POST",
    body: { email_address: email, referrer: opts.referrer ?? null },
  });
  await tag(email, `source:${opts.source}`).catch((e) => console.warn("[kit] tag failed:", e));
  return { state: subscriber.state };
}

const tagIds = new Map<string, number>();

/** Tag a subscriber, creating the tag the first time (Kit's create is idempotent on name). */
async function tag(email: string, name: string) {
  let id = tagIds.get(name);
  if (!id) {
    const { tag: t } = await kit<{ tag: { id: number } }>("/tags", { method: "POST", body: { name } });
    id = t.id;
    tagIds.set(name, id);
  }
  await kit(`/tags/${id}/subscribers`, { method: "POST", body: { email_address: email } });
}

export type BroadcastInput = {
  subject: string;
  previewText: string;
  content: string;
  description: string;
  /** null = save as a draft in Kit for review; a time = scheduled. */
  sendAt: string | null;
};

/** Create a broadcast to every confirmed subscriber. */
export async function createBroadcast(b: BroadcastInput): Promise<{ id: number; status: string }> {
  const templateId = Number(process.env.KIT_EMAIL_TEMPLATE_ID) || undefined;
  const { broadcast } = await kit<{ broadcast: { id: number; status: string } }>("/broadcasts", {
    method: "POST",
    body: {
      subject: b.subject,
      preview_text: b.previewText,
      content: b.content,
      description: b.description,
      // The archive lives on lampstandbible.com/newsletter, not on Kit's creator profile.
      public: false,
      published_at: new Date().toISOString(),
      send_at: b.sendAt,
      ...(templateId ? { email_template_id: templateId } : {}),
    },
  });
  return { id: broadcast.id, status: broadcast.status };
}

/**
 * Add a reader who already confirmed their email with Lampstand (an account that ticked
 * "newsletter" at sign-up) straight to the list as active, with no second confirmation.
 */
export async function addConfirmed(email: string, source: string) {
  await kit("/subscribers", { method: "POST", body: { email_address: email, state: "active" } });
  await tag(email, `source:${source}`).catch((e) => console.warn("[kit] tag failed:", e));
}
