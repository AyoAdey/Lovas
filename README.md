# Lovas

A private little app for two people in a relationship. Chat and call, track your dates, keep a shared calendar and playlist, check in on each other's mood and count down to your anniversary.

It's plain HTML, CSS and JavaScript. No frameworks, no build step and no install.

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
- the Face ID lock (it's a tap to unlock, not real biometrics)

Everything you enter is saved in **this browser only** (`localStorage`, key `lovas-v1`). It isn't sent anywhere, and two phones don't sync with each other.

## Project layout

```
index.html   page shell; loads styles.css and app.js
styles.css   all styling, organised in numbered sections; colours and fonts live in :root
app.js       all app logic, explained in the comment at the top of the file
fonts/       Playfair Display, DM Sans and Dancing Script (SIL Open Font License), with their licences
```

### Where to change things

- **Colours and fonts:** the `:root` block near the top of `styles.css`.
- **Starting data** (names, sample chats, plans, reminders, songs): `seed()` in `app.js`. Use **Settings › Reset all data** to reload it after you change it.
- **Date ideas, love questions, partner replies:** the `IDEAS`, `QUESTIONS` and `REPLIES` lists in `app.js`.
- **A screen's layout:** the `home()`, `chat()`, `dates()`, `calendar()` and `us()` functions in `app.js`.
- **What a button does:** find its `data-a="..."` name in the screen, then the function with that name in `A` (actions). Forms work the same way with `data-f` and `F`.

## Ideas for next steps

- A real backend (for example Firebase or Supabase) so both partners share one chat, calendar and mood in real time
- Push notifications for mood changes and reminders
- Real calls with WebRTC
- Photo uploads for memories
- Make it installable as a home-screen app (a PWA manifest and service worker)

## Credits

Fonts: [Playfair Display](https://github.com/clauseggers/Playfair-Display), [DM Sans](https://github.com/googlefonts/dm-fonts) and [Dancing Script](https://github.com/impallari/DancingScript), all under the SIL Open Font License 1.1. Their licences are in `fonts/`.
