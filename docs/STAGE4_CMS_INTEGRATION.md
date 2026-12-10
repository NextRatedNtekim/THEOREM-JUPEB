# Stage 4 — CMS integration, auth, sign-out and mock-data removal

Every change made to the app in this pass, grouped by area, with the
reason. Companion CMS changes are listed at the end (§9).

**How verified:** `tsc --noEmit` is clean (it had 3 errors) and
`expo export --platform android` bundles successfully. Nothing has been run
on a device or against your live CMS/Supabase — see §10 "Test this first".

---

## 1. Architecture: where content now comes from

| Concern | Before | Now |
|---|---|---|
| Subjects, sections, topics | Bundled mock data (`data/mockSubjects.ts`) | CMS `GET /api/mobile/subjects` (live hierarchy: Subject → Section 001–004 → Topic, with counts and per-student `locked`) |
| Study notes | Mock "note sections" + fake read progress | CMS notes (files) per section; opened via a short-lived signed URL |
| Past questions | Mock years/questions | CMS `kind=PAST`, Read Mode (answers included) |
| Practice questions | Mock questions, instant feedback | CMS `kind=PRACTICE`, taken as a server-graded practice CBT (answers never sent early) |
| CBT / Exam Simulation | Questions + scoring done on the phone | Server picks questions, holds answers, scores, stores history |
| Analytics | Hard-coded numbers | CMS `GET /api/mobile/analytics` + real history |
| Premium | Local flag flipped by a "demo" button | CMS `GET /api/mobile/me`; real Paystack checkout; server grants via webhook |
| Bookmarks | In-memory | Supabase `bookmarks` table (synced), questions looked up from CMS by id |
| Notifications | Hard-coded sample inbox | Real pushes received on this device (CMS sends; app now registers its token) |
| Exam history | In-memory (lost on restart) | CMS `GET /api/mobile/exams` |

Hierarchy and rules: **Subject → Section → Topic → Notes / Past / Practice**.
Past and Practice are never mixed. Premium is **per section**: a premium
section locks its notes, topics, past and practice questions.

## 2. Auth fixes and functional sign-out

- **Fixed compile errors (3 → 0):**
  - `lib/session.ts`: added the missing `routeForCompletion()` that `app/auth-callback.tsx` imports (it broke the Google sign-in return path).
  - `store/AuthContext.tsx`: added the missing `updatePassword()` that `reset-password.tsx` calls (the screen could never finish).
  - `components/ui/OtpInput.tsx`: ref callback returned a value (TS error); now returns nothing.
- **Password reset now actually reaches the app:** `sendPasswordReset` passes `redirectTo: Linking.createURL('reset-password')`. Before, the email linked to the Supabase site URL, so the in-app Reset Password screen was unreachable. **You must add `theorem://reset-password` (and your Expo dev URL) under Supabase → Authentication → URL Configuration → Redirect URLs.**
- `app/(auth)/_layout.tsx`: registered the missing `reset-password` screen.
- **Functional sign-out** (`store/AuthContext.tsx` → `signOut`): (1) detaches this device from push, (2) clears the cached CMS content (it carries the student's lock flags), (3) ends the Supabase session — and if that fails (offline) it still clears the local session so you are never stuck signed in.
- **Global auth gate** (`app/_layout.tsx` → `AuthGate`): whenever the session ends — Sign out, expiry, or the CMS rejecting the token — the app returns to the welcome screen from *any* screen. Before, signing out left you on a signed-in screen.
- **Per-account isolation:** every store (premium, history, bookmarks, notifications, active exam) resets when the user changes, and in-flight responses for the previous account are discarded, so one student's data can't appear for the next.
- `app/(tabs)/profile.tsx`: logout has a confirm dialog, a spinner, error handling and an immediate redirect.

## 3. API client (`lib/api.ts`)

- **Crash fixed:** it used to `throw` at import time if `EXPO_PUBLIC_API_BASE_URL` was missing, taking down the whole app. It now reports a normal error when a request is made.
- 20-second timeout; offline → `ApiError(0)` with a friendly message.
- On `401` it refreshes the session once and retries before signing the student out.
- Parses CMS error codes (`PREMIUM_REQUIRED` + the locked section id) so screens can send free students to the upgrade page.
- `errorMessage()` helper for safe user-facing messages.

## 4. New files

| File | Purpose |
|---|---|
| `services/content.ts` (rewritten) | Subjects/sections/topics (cached 60s, cleared on sign-out), notes, questions, bookmarks lookup |
| `services/exams.ts` | start / submit / history / analytics / clear history |
| `services/account.ts` | `me`, Paystack checkout, delete account |
| `hooks/useSubjects.ts`, `hooks/useAsync.ts` | Loading/error/stale-response-safe data hooks |
| `components/ui/AsyncState.tsx` | Shared loading / error (retry) / empty states |
| `components/content/ContentBrowser.tsx` | Shared "pick subject → pick section" screen for Notes / Past / Practice |
| `constants/subjectTracks.ts` | Subject-code → category map (config; see §8) |
| `constants/universities.ts` | University list (config; see §8) |
| `constants/support.ts` | Support/legal links from env vars; rows hidden until set |
| `lib/push.ts` | Registers/unregisters the device's push token with the CMS |
| `lib/checkout.ts` | Remembers the last Paystack reference for the "delayed" screen |

## 5. Screens changed

- **Study Notes** (`study-notes/index`, `[sectionId]`): subject → section → the section's notes + topics. Locked sections route free students to Upgrade. (`[topicId].tsx` removed.)
- **Past Questions** (`past-questions/index`, `[sectionId]`): Read Mode — filter by year; MCQ answers/explanations shown; theory shows the read-only model answer. (`[subjectId]/` removed.)
- **Practice Questions** (`practice-questions/index`, `[sectionId]`): topic/section practice runs as a server-graded practice CBT; theory practice is read-only. (`[topicId].tsx` removed.)
- **CBT tab / Exam Simulation / Active / Results / Review / History**: server-driven exams. Practice CBT = practice questions; Exam Simulation = past questions. Submitting is async with a retry prompt that keeps answers on screen; timer expiry auto-submits.
- **Home, Course Outline, Combination (subjects/university), Community, Analytics, Bookmarks, Notifications, Premium (upgrade/processing/success/failed/delayed), Subscription, Privacy, Device, Profile** — all moved off mock data (details in §6).
- **Course Outline** now shows the real approved outline (sections and topics). The dead "Full course outline (PDF)" rows were removed.
- **Analytics**: real overall accuracy, attempts, questions answered, highest score, average time, strongest/weakest subject, per-subject accuracy, score trend. The "Topics" tab became "Subjects" because the CMS tracks accuracy per subject, not per topic (topic-level stats don't exist yet).

## 6. Mock data and fake behaviour removed

- Deleted `data/mockSubjects.ts`, `mockPastQuestions.ts`, `mockAnalytics.ts`, `mockNotifications.ts`, `mockUniversities.ts`.
- Deleted `StreakContext` (hard-coded "12 days / 80%", used nowhere) and `NotesProgressContext` (fake "sections read" progress; notes are files now).
- **Premium:** removed `activatePremium()` / `resetPremium()` and the "Demo — pick an outcome" buttons. Processing screen now creates a real Paystack checkout, opens it, then polls the CMS until the webhook grants premium. Success screen no longer self-activates. Delayed screen shows the real reference/time and "Check status" really re-checks (it used to just wait 1.8s and say yes). Failed screen shows the real error.
- **Privacy:** "Delete my account" now really deletes (CMS exam history + push tokens, then the Supabase user, cascading to profile/bookmarks); it was a local-state wipe. Removed the fake "Download my data". Privacy/Terms rows show only when URLs are configured.
- **Device screen:** removed the fake "MOCK-DEVICE-ID", the false "Premium is bound to one device" claim, and the two buttons that showed pretend confirmations. Shows real device model/OS, account email, premium status, app version.
- **Community:** removed links pointing at `TODO_HANDLE` / `TODO_GROUP_INVITE`; Instagram, TikTok and the WhatsApp group appear only when their env var is set.
- **Support links:** all `wa.me/TODO_SUPPORT_NUMBER` buttons now use `EXPO_PUBLIC_SUPPORT_WHATSAPP` and hide when it isn't set.
- **Profile:** removed the "Study reminders" and "Exam countdown" toggles (they did nothing); "Push notifications" now reflects and controls the real OS permission/token. The edit-name pencil now works (it was inert). Removed the in-app Admin row.
- **In-app admin removed** (`app/admin/`, `lib/documents.ts`, `supabase/functions/get-upload-url`): content is now managed in the CMS. The Supabase `documents` tables from migrations 0003 are now unused (left in place; drop them whenever convenient).

## 7. Other fixes

- Combination subjects screen: a failed load used to spin forever; it now shows an error with retry. It also converts profiles saved before this change (slug ids like `biology`) to live subject ids, so no existing student loses their combination.
- Notifications screen: empty state wording; categories/routes come from the push payload (`data.category`, `data.route`).
- `app.json`: added the `expo-notifications` plugin.

## 8. Configuration that is *not* from the CMS (decide these)

1. **Subject categories** (`constants/subjectTracks.ts`): the CMS has no Science / Management / Arts concept, but the setup flow needs one. The mapping is by course code and follows standard JUPEB grouping — **confirm it**. Subjects whose code isn't listed appear under every category.
2. **Universities** (`constants/universities.ts`): the original placeholder list of **4** universities, unchanged. Supply the full list, or add a university model + endpoint to the CMS.
3. **Course codes** must match: the CMS subject's course code (e.g. `CHE`) is what links a subject to its category above.
4. **Premium price/duration** shown in the UI are constants (₦4,500, 9 months) in `PremiumContext.tsx`; the CMS charges `PAYSTACK_EXPECTED_AMOUNT_KOBO` — keep them in sync.

## 9. CMS changes made to support the app (in the CMS zip)

- `POST /api/mobile/premium/checkout` — **new**; starts a Paystack transaction tagged with the student's id (the webhook grants premium; this endpoint grants nothing).
- `GET /api/mobile/me` — now also returns `grantedAt` and confirmed `payments`; **new** `DELETE` deletes the account as described above.
- `GET /api/mobile/questions` — **new** `ids=` lookup (Bookmarks).
- `POST /api/mobile/exams/start` — **new** `subjectIds` (restrict a MIXED exam to the student's own subjects).
- `GET /api/mobile/exams` — adds `durationSeconds`; **new** `DELETE` clears the student's history.
- No database migration is needed for these.

## 10. Test this first (nothing here has run on a device)

1. Set `EXPO_PUBLIC_API_BASE_URL` and make sure the **CMS uses the same Supabase project** as the app — otherwise every request is a 401 and the app signs the student out.
2. In the CMS: subjects need course codes, sections need topics, and content must be **published**.
3. Sign up → set up combination → browse Study Notes / Past / Practice → take a Practice CBT and an Exam Simulation → check History and Analytics.
4. Sign out from Profile; you should land on the welcome screen, and signing in as a different account must show none of the first account's data.
5. Premium: Paystack **test mode** + the webhook URL set in Paystack; pay, confirm premium flips and premium sections unlock.
6. Push needs a development/production build on a physical device (not Expo Go).
7. **Security:** the `.env.local` in the zip you sent contained a database password (`Supabase_database_password`). It is excluded from the files returned to you — **rotate that password** and keep it out of any `EXPO_PUBLIC_*` variable and out of Git.

---

## 11. Password-reset email: URL configuration and branding

**Symptom:** tapping the reset link on a phone opened `localhost:8081` ("refused to connect"). `localhost` on a phone is the phone itself.

**Cause:** the link's destination is the `redirectTo` the app sends *if it is in Supabase's allow-list*, otherwise Supabase falls back to the project's **Site URL**. Both were pointing at a development address.

**Fix (Supabase Dashboard → Authentication → URL Configuration):**
- **Site URL:** a real public https address (e.g. `https://theorem-cms.vercel.app`) — never localhost.
- **Redirect URLs:** `theorem://**` (the app's scheme from `app.json`; covers production and development builds) and `exp://**` (Expo Go during development, whose address changes with your Wi-Fi IP).
- The app sends `redirectTo: Linking.createURL('reset-password')` (`lib`/`AuthContext`), which is `theorem://reset-password` in builds. The app uses the PKCE flow, so the link must be opened on the same phone/app install that requested it.

**Branding:** `supabase/email-templates/reset-password.html` — paste into Authentication → Emails → Templates → Reset Password. For real users also configure custom SMTP (Authentication → SMTP Settings): Supabase's built-in sender is for testing only (very low rate limit, restricted recipients, "Supabase Auth" sender name).

---

## 12. Diagrams and tables in questions (post-Stage 4)

The CMS can now attach images (diagrams) to a question, to each option, and to the explanation / model answer, and
accept tables written as pipe tables (`| A | B |` / `| --- | --- |` / `| 1 | 2 |`) in the question, explanation and
model answer. The app renders both everywhere a question appears:

- `lib/richText.ts` — table parser (identical copy of the CMS's `src/lib/rich-text.ts`; keep the two in sync).
- `components/content/RichText.tsx` — paragraphs plus real tables (scrolls sideways when wide). Plain text renders as before.
- `components/content/QuestionImages.tsx` — diagrams per slot, correct proportions, loading spinner, "couldn't load"
  fallback, tap to view full screen. Image URLs are signed and expire after ~1 hour.
- Wired into: CBT (`cbt/active.tsx`), result review (`cbt/review.tsx`, which now also shows each question's
  explanation after grading), Read Mode / Practice cards (`QuestionCard.tsx`), and Bookmarks.
- Types: `QuestionImage`/`ImageSlot` in `services/content.ts`; `images` added to `Question`, `ExamQuestion`,
  `ExamResultQuestion` and `CbtQuestion`.
- Study notes are now one per section in the CMS; the app's section screen needs no change (it lists whatever the
  section has, now a single note).

---

## 13. Server-error message

`lib/api.ts`: a 5xx response with no readable body now reads "The server ran into a problem. Please try again in a moment."
instead of "Request failed (500)". The CMS now returns a JSON `SERVER_ERROR` for unexpected failures (see CMS docs §16).

---

## 14. Student setup from the CMS: tracks, universities, locked subject combination

**Before:** the three track cards, the 4-university list, the subject-to-track map and the student's choices were hard-coded
in the app / stored in the Supabase `profiles` row (which the student could overwrite). **Now** all of it comes from the CMS.

- `services/setup.ts` — `getSetupOptions` (tracks with their subjects, universities, subjects-per-student), `getCombinationState`,
  `saveCombination`, `requestCombinationChange`, `cancelCombinationChange`.
- `store/CombinationContext.tsx` (new) — the student's locked combination + change-request state, and the in-progress draft
  across the three setup screens. `StudentProfileContext` now derives `track`/`university`/`subjectIds`/`isComplete` from it
  (names unchanged, so other screens didn't change); name and avatar still come from Supabase.
- `lib/session.ts` — "setup complete" is now "has a combination" (asked of the CMS). Students who chose subjects before this
  are imported by the CMS automatically — **no one redoes setup**.
- `app/combination/track|university|subjects.tsx` — rebuilt on live data. Track icon/colour/description are admin-edited
  (`constants/trackStyle.ts` maps presets to icons/colours); the number of subjects is the admin setting. Confirming shows the
  pop-up: *"Note: your subject combination can't be changed after you confirm…"*.
- `app/profile/combination.tsx` (new) + a "Subject combination" row in Profile — shows the locked choices, request status
  (pending / rejected with the admin's note / approved) and a "Request a change" button (once a month, needs approval).
- Community: the "Change university" picker was removed (the university is part of the locked combination).
- Removed: `constants/universities.ts`, `constants/subjectTracks.ts`, `getSubjectsByTrack`.

---

## 15. Calculator and "Browse by year"

**Calculator.** A basic calculator that opens over any screen: `+ − × ÷`, brackets and `%` (divides by 100), with normal
operator precedence (2+3×4 = 14), a live answer preview while typing, auto-closing of open brackets on `=`, and no
floating-point noise (0.1+0.2 = 0.3). Fully offline; it never touches exam state.
- `lib/calc.ts` — engine (own parser, no `eval`); `components/calculator/CalculatorModal.tsx` — the sheet;
  `store/CalculatorContext.tsx` — one calculator for the whole app (`useCalculator().open()`), keeps its numbers if closed and reopened.
- Entry points: calculator button in the CBT header (next to the timer), top-bar icon on Past/Practice question screens and the
  year screen, and a "Calculator" row in Library.

**Browse past questions by year.** After choosing a subject on Past Questions there is now a **By section | By year** switch.
"By year" lists the years that have past questions (with counts; a year that exists only in Premium sections shows a lock and goes
to Upgrade). A year opens `app/past-questions/year/[year].tsx`: every section's questions for that year in one list, grouped
under section headings (001, 002, …), with filters for section and Objective/Theory and a banner when some sections are Premium.
- `ContentBrowser` gained an optional `yearPath` (only Past Questions passes it, so Study Notes and Practice are unchanged).
- `services/content.ts` → `getPastYears(subjectId)` (new CMS endpoint `GET /api/mobile/questions/years`).

---

## 16. Secure study notes and permanent screenshot blocking

**Problems fixed.** (1) Study notes opened a signed Cloudflare link in the phone's browser, so the link could be copied and
sent to anyone for ten minutes. (2) "Block screenshots on premium content" was an optional switch, off by default.

**Notes are now read inside the app.**
- Tapping a note downloads it into the app's private storage and opens it in an in-app PDF reader
  (`app/study-notes/read.tsx`, using `react-native-pdf`). No link is ever shown or opened; the CMS issues a 60-second link that the app's
  downloader uses once and discards. No share or export button exists.
- `lib/secureNotes.ts` — download manager. Files live in `documentDirectory/secure-notes/<userId>/`, are checked to really be PDFs,
  are re-downloaded when the admin replaces the note, and are **deleted on sign-out and account deletion**.
- Premium is re-checked after download: online, every open is verified with the CMS (a note whose section the student no longer
  has is deleted); offline, a downloaded note opens only if it was verified in the last 7 days **and** the account still has Premium
  for a Premium section. Downloaded notes of the current section are still listed when the phone is offline.
- A faint watermark with the student's email is tiled over the pages (`components/content/Watermark.tsx`) so a photo of the screen identifies its source.
- Only PDFs can be opened in the app; a Word note shows "Not available in the app yet" (the CMS now accepts PDF only).

**Screenshots and screen recording are blocked everywhere, always.** `app/_layout.tsx` calls `preventScreenCaptureAsync` for the
whole app; nothing calls `allowScreenCaptureAsync`; the switch in Privacy is gone (that screen now just states it). On Android this
stops screenshots, shows black in recordings/casts and blanks the recent-apps preview. Because Android's `Modal` is a separate window
that this protection doesn't cover, the diagram zoom was rebuilt as an in-window overlay (`store/ImageZoomContext.tsx`).

**Requires a new native build** (`react-native-pdf`, `react-native-blob-util`): `eas build -p android --profile preview`.
**Limits (honest):** a phone camera pointed at the screen, or a rooted device, can still capture content — the watermark deters sharing,
nothing can prevent it. On iOS, Apple doesn't let apps block screenshots outright; recordings are blanked but treat screenshots as best-effort.

---

## 17. UI redesign, phase 1 — "frosted solid", dark mode, skeletons, Google logo, Home

**Why the glass left white trails.** `GlassSurface` stacked a `BlurView`, a translucent fill and an Android `elevation` shadow. On Android
(Expo SDK 54) `BlurView` does not blur (it falls back to a plain translucent layer — Expo's docs) and an elevation shadow is drawn *through* a
translucent fill (React Native issue #25093), producing the grey halos and rectangles behind text.

**Surfaces (`components/ui/GlassSurface.tsx`, both tab bars).** Cards are now near-opaque fills + hairline border + a soft `boxShadow`
(drawn only outside the edge) + a faint top highlight. Same props, so every screen picks it up. No blur, no elevation, identical on every device.

**Dark mode (`constants/glass-colors.ts`, `GlassBackground.tsx`).** New dark palette (background `#0F120C`, lighter cards, visible borders,
muted text `#B4BFA5`); the bright lime background circles are now quiet olive shapes. A selected CBT option is a lime outline + faint tint
instead of light text on lime (was 1.16:1). New tokens: `edge`, `shadow`, `onLime`, `selectedFill/Border`, `onSelected`, `skeleton`, `skeletonShine`.
Measured: text on cards 15.7:1, muted text 9.1:1, dark text on lime buttons 14.4:1.

**Skeleton loading (`components/ui/Skeleton.tsx`).** `LoadingState` now renders shimmering skeletons (list / card / home) instead of a spinner on an
empty screen, so every screen that used it changed at once. Spinners remain only inside buttons.

**Google sign-in (`BrandIcons.tsx`, `SocialButton.tsx`).** Official multi-colour G, Google's light/dark button colours, approved wording,
logo-then-label layout (12/10/12), system font for the label. Email uses a real mail icon. Height is set explicitly (the old button could render at zero height).

**Home (PDF screen 01), all real data.** Study streak + weekly ring from the days a CBT was submitted (`lib/streak.ts`, tested); Continue learning
= last practice (or first subject); upgrade card only for free accounts. Quick access removed; its Flashcards/Tips replacement awaits approval.

**Bug fixed:** the last lines of long answer options were cut off (CBT, review, Read Mode). My diagram change had put a `flex: 1` Text inside a
`flex: 1` wrapper, which collapses the text height; the extra `flex: 1` is removed.

**Phase 1b.** Library (PDF 02): removed the inert Search button (the app has no search, so a dead button was fake behaviour), hero card uses the
bright brand gradient in both themes so its dark text always has contrast, chevrons raised from 40% to 75% so rows read as tappable.
Bottom padding on every tab/stack screen raised (130 → 170) so the floating tab bar never covers the last card or the Log out row.

# docs need

EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key


EXPO_PUBLIC_API_BASE_URL=https://your-cms.vercel.app

# ── Optional: support + legal + community (rows are hidden until set) ──
# Support WhatsApp number, digits only with country code: 2348012345678
EXPO_PUBLIC_SUPPORT_WHATSAPP=
EXPO_PUBLIC_PRIVACY_URL=
EXPO_PUBLIC_TERMS_URL=
EXPO_PUBLIC_INSTAGRAM_URL=
EXPO_PUBLIC_TIKTOK_URL=
EXPO_PUBLIC_WHATSAPP_GROUP_URL=
