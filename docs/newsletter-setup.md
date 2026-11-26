# The Lampstand Weekly: newsletter setup (Kit)

Kit (kit.com) keeps the list, sends confirmations and handles unsubscribes. Lampstand builds each issue from its own catalogue and hands it to Kit.

## How it works

| Piece | Where |
|---|---|
| Sign-up page and past issues | `/newsletter`, `/newsletter/<sunday>` (app/newsletter) |
| Sign-up form (footer, More menu, /welcome, /profile, each issue page) | components/newsletter/NewsletterSignup.tsx → `/api/newsletter/subscribe` |
| Issue content (verse, chapter, story, tip) | lib/newsletter/issue.ts, decided by the date alone |
| Upcoming issues, exactly as they'll be sent | `/newsletter/preview` (noindex) |
| Weekly job | Vercel Cron, Saturday 09:00 UTC → `/api/newsletter/send` (vercel.json) |
| Issues already created (one per Sunday) | Supabase `newsletter_issues` |
| Accounts that ticked "newsletter" at sign-up | Copied to Kit as confirmed subscribers by the weekly job (`profiles.newsletter_synced_at`) |

- **First 3 issues are drafts.** The job saves them in Kit (Broadcasts → Drafts). You read and send them yourself.
- **From issue 4, issues are scheduled.** Each one goes out automatically on Sunday at 12:00 UTC (7 am ET, 5:30 pm IST).
- **Settings:** change the number of draft issues with `NEWSLETTER_DRAFT_ISSUES` and the send hour with `NEWSLETTER_SEND_HOUR_UTC`.
- **Sign-up flow: single opt-in** (chosen 26 Nov 2026). Sign-ups go straight onto the list as active, and the form subscription starts the welcome sequence. To ask people to confirm instead, set `NEWSLETTER_DOUBLE_OPT_IN=1` and switch the form's incentive email on. Each sign-up is tagged `source:<place>`, for example `source:footer` or `source:account`.

## One-time setup in Kit

1. **Create the account.** Sign up at kit.com. The free Newsletter plan is enough to start.
2. **Set the sender.** Under Settings → Email, set:
   - sender name `Lampstand`
   - sender address, for example `hello@lampstandbible.com`
   - your postal address (required by law, and Kit adds it to the footer)
3. **Verify the domain.** Under Settings → Email → Sending domain, add `lampstandbible.com`. Kit shows some DNS records (CNAMEs for DKIM and the return path). Add them at GoDaddy, then click Verify. They don't clash with the Resend records planned in accounts-setup.md.
4. **Create the form.** Go to Grow → Landing Pages & Forms → Create → Form → Inline, and name it "Lampstand newsletter". In its settings:
   - Incentive → **Send incentive email: OFF** (single opt-in). The welcome sequence greets new readers instead.
   - The number in the form's URL (`/forms/1234567/edit`) is `KIT_FORM_ID`.
5. **Set the email template (optional).** Under Send → Email templates, make a simple template with the flame logo and set it as the default. If you'd rather not change the default, put its id in `KIT_EMAIL_TEMPLATE_ID`. The issue HTML expects a *Classic* style template, which wraps the content and adds the unsubscribe link.
6. **Create the API key.** Under Settings → Developer, create a V4 API key. It's shown only once.
7. **Add the environment variables.** Add them in **both** `.env.local` and Vercel (Production):

   ```
   KIT_API_KEY=...
   KIT_FORM_ID=...
   CRON_SECRET=...            # already in .env.local; copy the same value to Vercel
   # optional
   KIT_EMAIL_TEMPLATE_ID=
   NEWSLETTER_DRAFT_ISSUES=3
   NEWSLETTER_SEND_HOUR_UTC=12
   ```

   Vercel Cron sends `Authorization: Bearer $CRON_SECRET` on its own once `CRON_SECRET` is set there.
8. **Create the welcome sequence.** Under Send → Sequences, create "Welcome", and use Automations to start it when someone subscribes to the form. Paste the three emails below.

## Test

```powershell
# What Sunday's issue will contain (creates nothing)
curl.exe -H "Authorization: Bearer $env:CRON_SECRET" "https://lampstandbible.com/api/newsletter/send?dry=1"
# Create it in Kit now, instead of waiting for Saturday
curl.exe -H "Authorization: Bearer $env:CRON_SECRET" "https://lampstandbible.com/api/newsletter/send"
```

Sign up at `/newsletter` with your own address. Check Kit shows you as an active subscriber with a `source:newsletter-page` tag, and that welcome email 1 arrives.

**Keep the list clean:** about once a month, remove subscribers who haven't opened in 90 days (Kit → Subscribers → filter "Cold subscribers"), and keep Kit's bot protection on.

---

## Confirmation email (only if double opt-in is switched on)

**Subject:** Please confirm: The Lampstand Weekly

> One click and you're in.
>
> [Confirm my subscription]
>
> Every Sunday you'll get a verse for your week, a chapter to hear read softly, a Bible story to fall asleep to, and one small tip.
>
> If you didn't ask for this, just ignore this email.
>
> Lampstand

## Welcome sequence

**Email 1, right away. Subject: Welcome to the Lampstand Weekly**

> Welcome. We're glad you're here.
>
> Lampstand reads the Bible aloud, word for word from the Berean Standard Bible, in two ways. **Walk** reads a chapter clearly for the daytime: your commute, a walk or the dishes. **Sleep** reads the same chapter slowly and softly for the end of the day, with a painting for every passage.
>
> A good place to start tonight is Psalm 23 in Sleep. It's free to listen. [Listen to Psalm 23](https://lampstandbible.com/?tab=sleep&utm_source=newsletter&utm_medium=email&utm_campaign=welcome-1)
>
> Your first weekly issue arrives on Sunday. Reply any time. We read every reply, and if you send a prayer request, we will pray for you.

**Email 2, after 2 days. Subject: Ten seconds that make it a habit**

> Most people who keep a Bible habit tie it to something they already do: coffee, the drive to work, turning off the light.
>
> Lampstand opens like an app if you add it to your home screen. It takes about 30 seconds, and you don't need an app store. [See how](https://lampstandbible.com/install?utm_source=newsletter&utm_medium=email&utm_campaign=welcome-2)
>
> Then try one chapter in Walk tomorrow morning, and the same chapter in Sleep tomorrow night. Hearing it twice, in two moods, is how it stays with you.

**Email 3, after 5 days. Subject: Stories to fall asleep to**

> Some nights a whole chapter is too much. For those nights there are the stories: gentle retellings of Sarah, Ruth, Hannah, Esther, Noah, Joseph, Daniel, Jonah and more, about 12 to 23 minutes each, read by Leona and Theo.
>
> They're part of Lampstand Premium, with all the Psalms, Exodus, John and the rest of the library. Your first 7 days are free. [Try Premium free](https://lampstandbible.com/pricing?utm_source=newsletter&utm_medium=email&utm_campaign=welcome-3)
>
> Either way, the newsletter stays free, and Genesis and the best-loved Psalms stay free to hear.
