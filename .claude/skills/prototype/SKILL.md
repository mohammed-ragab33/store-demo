---
name: prototype
description: Build a clickable mobile-app prototype for a client from a short description (Arabic or English), publish it to this repo's GitHub Pages under apps/, and reply with a shareable link plus a ready-to-send message for the client. Use whenever the user asks for a prototype, mockup, demo, "بروتوتايب", "نموذج أولي", or "اعمل تطبيق لعميل". Also use to update an existing client prototype.
---

# Prototype agent

Goal: description in → working, polished, clickable prototype online → link out. Keep momentum; don't over-ask.

## 1. Understand the request
Extract: client/brand name, app type, target users, main flows, brand color, language (default Arabic RTL, Egyptian-friendly wording), currency (default ج.م).
- Ask the user ONLY if the app's core purpose is unclear. Everything else: pick sensible defaults and list them in the final reply.
- Updating an existing prototype? Find it with `ls apps/` and edit that folder instead of creating a new one.

## 2. Create the folder
```bash
scripts/new-prototype.sh <latin-slug> "<App name>"
```
It prints `DIR=apps/<slug>-<rand>` and `URL=...`. The random suffix keeps client links hard to guess — never remove it.

## 3. Design the screens (edit `$DIR/index.html` only)
Plan 6–10 screens covering the real flows end to end, e.g. splash/onboarding → login (OTP) → home → list/search → details → cart/booking → checkout → success → orders/tracking → profile. Every button must lead somewhere (screen, sheet, or toast) — no dead taps.

Runtime conventions (from `proto.js`, no custom JS needed):
- `<section class="screen" data-screen="name" data-tabbar>` — screen; `data-tabbar` shows the bottom tab bar. First screen in the file is the start screen.
- `data-go="name"` navigate · `data-back` back · `<nav class="tabbar"><button data-tab="name">`
- `data-sheet="id"` opens `<div class="sheet" id="id">` · `data-close` closes it
- `data-toast="text"` · `data-set="key=value;k2=v2"` + `data-fill="key"` for simple state (selected item, cart count…)
- Search & filters MUST work — never ship a decorative search box or category chip. Use `data-list-id` / `data-cat` / `data-keywords` on items, `<input data-search="id">`, `data-filter-for="id"` + `data-filter="cat"` chips, `data-filter-section`, and a friendly `data-empty="id"` state. From other screens: `data-pick="id:cat"`, `data-focus="id"`, `data-scroll="elementId"`. Add `data-keywords` (active ingredient, synonyms, English name) so realistic searches hit.
- Item options must fit the item (weight / pieces / size / doneness / none) — don't put one generic size picker on everything.
- Custom logic if really needed: `window.PROTO.onScreen = (name, state) => {}` and `window.proto.go/toast/refresh`.

Design rules:
- Set `PROTO.name`, `PROTO.primary`, `PROTO.primarySoft` to the client's brand. Use Tailwind v4 classes (`bg-primary`, `bg-primary-soft`, `bg-linear-to-br`, …) and Lucide icons (`<i data-lucide="...">`).
- Real, specific Arabic content (names, prices, addresses, statuses) — never lorem ipsum or "المنتج 1".
- Images: client-provided files go in `$DIR/assets/`. Otherwise use emoji, icons, gradients, or illustrated blocks — don't hotlink random web images.
- Mobile first: comfortable 44px+ tap targets, consistent spacing (px-5), rounded-2xl cards, clear hierarchy, one primary action per screen.
- Don't edit `apps/_template/` unless the user asks to improve the base for all future prototypes. Don't touch the repo-root `index.html` (separate live demo) or other clients' folders.

## 4. Verify — mandatory
```bash
node scripts/check.mjs "$DIR" "$TMPDIR_OR_SCRATCHPAD/shots"
```
Fails on JS errors, links to missing screens/sheets, or screens that don't open. Fix and rerun until `OK`. Then LOOK at several screenshots (Read the PNGs) and fix anything ugly: overflow, clipped text, broken RTL, empty areas.

## 5. Publish
```bash
git add "$DIR" && git commit -m "Prototype: <App name> (<client>)"
git push -u origin main
```
GitHub Pages serves `main`, so pushing is what makes the link live. Retry network failures up to 4× with backoff (2s, 4s, 8s, 16s). If the push is refused for permissions, stop and tell the user to reconnect GitHub at https://claude.ai/connect-github (the Claude GitHub App must be installed on this repo) — don't claim the link works.
After pushing, Pages needs ~1–2 minutes. Optionally confirm with `curl -sI <URL>` (may be blocked by the sandbox network — then just say it'll be live in a couple of minutes).

## 6. Reply (in the user's language)
1. The link (`URL=` from step 2).
2. Screens built + the flow to try, in 3–6 bullets; assumptions/defaults you chose.
3. A ready-to-paste WhatsApp message for the client, e.g.:
   > أهلاً أستاذ <name> 👋 ده النموذج الأولي لتطبيق <App>، تقدر تجربه من الموبايل وتدوس على كل الزراير: <URL> — مستنيين ملاحظاتك 🙏
