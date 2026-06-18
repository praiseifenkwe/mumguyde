# MumGuide — CareCode Hackathon Demo Script (all-slides format)
10 min present + 4 min Q&A. All-slides, no live demo — see SLIDES_OUTLINE.md for the deck this script follows. Practice out loud at least once with a timer before you join.

## ⚠️ Say this, not what's in your written description
- Your submitted description says "enters her phone number" — **the app actually uses email + a one-time code (OTP)**, not a phone number. Say: *"she signs up with just her email — no password to remember, no phone number to verify."* If asked about the discrepancy: you iterated to email-based OTP for reliability across Nigerian carriers/devices during build — true and reasonable.
- Antenatal "reminders" — phrase as: *"the app surfaces her next antenatal visit automatically on her home screen, and sends her weekly pregnancy updates as push notifications."* Don't claim a push fires N days before each specific ANC visit — that's not what's built. Vaccine reminders ARE real, and only fire for shots she hasn't had yet — say that one with full confidence.
- Ask MamaBot — if asked whether it's live: *"it's wired to HelpMum's MamaBot-Llama and vax-llama models through a translation pipeline — pregnancy and vaccine questions route to different fine-tuned models, non-English questions translate both ways. We're finishing dedicated hosting for these models post-hackathon."* Said once, confidently, then move on.

---

## Slide-by-slide narration (matches SLIDES_OUTLINE.md)

**Slide 1 — Title** (10 sec)
Just say the name and one line: "MumGuide — a Nigerian mother's companion from pregnancy through her baby's first year."

**Slide 2 — The Problem** (40 sec)
"Nigeria loses about 82,000 mothers every year to pregnancy-related complications. 2,300 children under five die every day. The tragedy isn't always lack of care — it's lack of consistent, localized guidance. A mother in Kano or rural Ogun State often doesn't know what danger sign means she needs to go to hospital right now, when her next antenatal visit is, or when her baby's next vaccine is due. And almost everything available is in English — not Yoruba, Igbo, or Hausa, the languages mothers actually think in."

**Slide 3 — The Solution** (30 sec)
"MumGuide is the one app that follows a Nigerian mother continuously — from the day she finds out she's pregnant, through delivery, through her baby's first year of vaccinations — entirely in her own language, on the phone she already has."

**Slide 4 — Onboarding** (30 sec)
"She onboards in under two minutes: pick a language, say whether she's pregnant or has delivered, and she's in. No password, no phone verification — just email and a code."

**Slide 5 — Home: Guided, Not Searched** (50 sec)
"This is the heart of the app. She opens it and immediately sees what matters this week — her baby's development, what to do, her next antenatal visit — without having to think about what to check or where to look. The app tells her, she doesn't have to ask. That's the core design idea behind everything we built: she's never staring at a blank screen wondering what to do next."

**Slide 6 — Built for Nigeria, In Her Language** (40 sec)
"Same screen, same data — Yoruba instead of English. Igbo and Hausa work identically. This isn't a translation layer bolted on top — the content was built natively in all four languages."

**Slide 7 — Her Full Journey** (45 sec)
"Beyond the home screen, there's a full timeline: the antenatal schedule, danger signs, breastfeeding and newborn care guides — and a postpartum depression check-in, which almost no maternal health app in Nigeria addresses, despite how common it is here."

**Slide 8 — Navigation** (20 sec)
"Everything's reachable in one tap from anywhere — settings, account, sign out, all five main sections, no matter where she is in the app."

**Slide 9 — The Moment She Delivers** (40 sec)
"Same login, same account — the moment her status changes from pregnant to delivered, the entire app reorients itself around her baby instead of her pregnancy. Automatically, no separate signup."

**Slide 10 — Vaccines, Tracked Properly** (50 sec)
"This is the full NPHCDA immunization schedule. She marks what's been given, and reminders only fire for vaccines she hasn't had yet — she's never bothered for a shot she's already gotten. Every vaccine here is free at government facilities, and we tell her that explicitly, because cost confusion is a real barrier."

**Slide 11 — Find Care, Ask MamaBot** (40 sec)
"She can find the nearest health center on a map. And she can ask MamaBot anything — her question gets routed to a pregnancy or vaccine-specific AI model, and translated both ways if she's asking in Yoruba, Igbo, or Hausa."

**Slide 12 — Why Mobile, Not a Website** (35 sec)
"We built this mobile-first, not as a website, because of who's actually using it. Most of our target users access the internet primarily through a phone, often on limited data and inconsistent connectivity. A native app lets us cache content locally so it still works when her connection drops, and lets us send her a push notification when a vaccine is due — a website can't reliably do either of those on the phones and data plans most Nigerian mothers actually have."

**Slide 13 — What's Next** (35 sec)
"Looking ahead — this isn't built yet, it's where we want to take it — we want to let her bring her family into the journey. A partner or her mother could join her account and get the same guidance, the same danger-sign alerts, the same vaccine reminders. Maternal health in Nigeria is a family responsibility, not just an individual one, and we want the app to reflect that. Alongside that: clinical and native-speaker review of all content, and dedicated hosting for the AI models."

**Slide 14 — Thank You** (10 sec)
"MumGuide isn't a content app a mother has to remember to check. It's a guide that follows her — in her language, through every stage, automatically. Thank you — happy to take questions."

---

## Anticipate these questions
- **"How accurate is the medical content?"** — Honest answer: structure follows the real NPHCDA immunization schedule and WHO's 8-contact ANC model; specific wording was written for this build and hasn't yet had clinical or native-speaker review — that's the explicit next step before real launch.
- **"Why slides instead of a live demo?"** — "We wanted to make sure every judge sees the actual screens clearly and that nothing depends on a live network connection during the call — we're happy to do a live walkthrough afterward if anyone wants one."
- **"Why not WhatsApp/USSD instead of an app?"** — Push notifications, offline caching, and a richer guided experience than chat-based interfaces allow; nothing stops a future WhatsApp companion channel.
- **"What does it cost to run?"** — Supabase free tier + Vercel serverless + (eventually) hosted inference for the AI models; main future cost is model hosting.
- **"How do you handle low literacy?"** — Honest answer: current content is text-based; voice/audio narration in local languages is a natural next step.
