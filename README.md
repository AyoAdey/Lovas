# Lovas

**Actual application foundation:** see [apps/mobile](apps/mobile/README.md) for the Expo and Supabase development setup. The single-browser concept below remains intact.

A single-browser demo for two people in a relationship. Chat and call, track your dates, keep a shared calendar and playlist, check in on each other's mood and count down to your anniversary.

It's plain HTML, CSS and JavaScript. No frameworks, no build step and no install.

Browse the [features, flows and components](FEATURES.md) for every tab in the current demo.

Read [Lovas through both partners’ eyes](COUPLES_UX.md) for a guided walkthrough and questions to discuss together.

## Try the simulation

In Codespaces, run `python3 -m http.server 8000 --bind 127.0.0.1` from the project root. Open port 8000 in the Ports panel and keep its visibility private.

1. Open Settings to change the names and try the mood alert.
2. Send a Chat message and wait about three seconds for a reply. Try the voice and video screens.
3. Log a date in Dates and check Calendar. Completed dates stay in history.
4. Answer the daily question in Us. Refresh immediately to see the simulated reply resume.
5. Use Settings › Reset all data to return to the sample couple. This erases your changes.

## Open it

- **On your computer or phone:** download the repo (or the zip) and open `index.html` in Chrome, Safari, Edge or Firefox.
- **As a website:** turn on GitHub Pages (Settings › Pages › deploy from the `main` branch, root folder). GitHub gives you a link that opens the app directly.

On a phone it fills the screen; on a computer it shows inside a phone frame.

## What it does

| Screen | Features |
| --- | --- |
| **Home** | Live anniversary countdown, days since your last date, partner's mood, mini playlist player, call/video/message buttons, a "send love" button, next plan |
| **Chat** | Messages with quick replies, voice and video call screens with a timer, a mood-change notice |
| **Dates** | Days since your last date, how often you want a date (overdue/on-track), log a date, date ideas you can filter and plan straight into the calendar |
| **Calendar** | Month view with colour-coded plans, add and delete plans, reminders you can switch on and off, add or delete |
| **Us** | Your mood, partner's mood with alerts, daily love question (answers reveal when both reply), memories, playlist, Face ID-style lock |
| **Settings** (gear icon) | Your names, the date you got together, a demo of a mood alert, reset all data |

## Simulated for now

There's no server yet, so the partner side is acted out on your device:

- the partner's chat replies, mood changes and love-question answers
- voice and video calls (the screens work; no audio is sent)
- music playback (the progress bar moves silently) and notifications
- the Face ID lock (it's a tap to unlock, not real biometrics)

Changes are stored in **this browser only** (`localStorage`, key `lovas-v1`). Use sample data. Storage can be blocked or cleared, and two phones don't sync with each other.

## Project layout

```
Lovas.html   compatibility redirect to index.html, keep the project files together
index.html   page shell; loads styles.css and app.js
couple.png   generated sample photo for the anniversary card
styles.css   all styling, organised in numbered sections; colours and fonts live in :root
app.js       all app logic, explained in the comment at the top of the file
fonts/       Playfair Display, DM Sans and Dancing Script (SIL Open Font License), in WOFF2 format
```

### Where to change things

- **Colours and fonts:** the `:root` block near the top of `styles.css`.
- **Starting data** (names, sample chats, plans, reminders, songs): `seed()` in `app.js`. Use **Settings › Reset all data** to reload it after you change it.
- **Date ideas, love questions, partner replies:** the `IDEAS`, `QUESTIONS` and `REPLIES` lists in `app.js`.
- **A screen's layout:** the `home()`, `chat()`, `dates()`, `calendar()` and `us()` functions in `app.js`.
- **What a button does:** find its `data-a="..."` name in the screen, then the function with that name in `A` (actions). Forms work the same way with `data-f` and `F`.

## Browser regression test

With Node.js 22+ installed, run these commands from the repository root. Only tests need Playwright.

```sh
npm install --no-save --package-lock=false playwright
npx playwright install chromium
node --test tests/demo.test.cjs
```

The test uses an isolated browser profile. Set `DEMO_URL=http://127.0.0.1:8000/` to test a running preview instead of the local file.

## Ideas for next steps

- A real backend (for example Firebase or Supabase) so both partners share one chat, calendar and mood in real time
- Push notifications for mood changes and reminders
- Real calls with WebRTC
- Photo uploads for memories
- Make it installable as a home-screen app (a PWA manifest and service worker)

## Credits

Fonts: [Playfair Display](https://github.com/clauseggers/Playfair-Display), [DM Sans](https://github.com/googlefonts/dm-fonts) and [Dancing Script](https://github.com/impallari/DancingScript), all under the SIL Open Font License 1.1. Their licences are in the repository root.
