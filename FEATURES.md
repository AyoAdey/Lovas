# Lovas features, flows and components

This reference describes the current browser demo. For a day in the couple’s life, read [Ayo and Tolu’s walkthrough](COUPLES_UX.md).

**One person controls the demo.** Ayo is the default user and Tolu is the simulated partner. Both names are editable. There is no sign-in, account pairing, partner switch, server or cross-device sync. A confirmation that a partner was notified describes the simulation.

## Navigation

Open `index.html` → unlock if enabled → Home or the linked tab. The bottom bar stays available across five screens. Browser Back and Forward follow tab changes. The old `Lovas.html` link redirects to the main app.

| Tab | What you can do | Main components |
| --- | --- | --- |
| Home · `#home` | Check relationship milestones and jump into an activity | Wordmark, Demo badge, settings and bell buttons, paired initials, heart, photo countdown, action row, summary cards, mini player, next plan |
| Chat · `#chat` | Exchange simulated messages and start calls | Partner header, status, phone and video buttons, conversation log, timestamps, day separators, typing indicator, quick replies, message field, send button |
| Dates · `#dates` | Track time together, find ideas and log outings | Last-date counter, status badge, frequency selector, upcoming dates, category filters, idea cards, random suggestion |
| Calendar · `#calendar` | Browse plans, add events and manage reminders | Month controls, weekday grid, selected day, coloured dots and legend, event list, reminder switches |
| Us · `#us` | Share moods, answer a question and revisit memories | Mood buttons, partner card, alert switch, answer form, memory strip, playlist and date shortcuts, streak, love languages, lock switch, settings |

## How each feature works

### Home

- **Relationship summary** — The names, initials and day count use Settings. Tap the paired initials to open Us. The day count includes the first day.
- **Anniversary** — The sample photo carries the anniversary name, date, live days, hours, minutes and seconds, plus a progress bar for the relationship year. The photo is fixed.
- **Send love** — Tap the heart or **Us → Send love**. The demo shows a confirmation and records a system entry in Chat. The Home heart animates.
- **Shortcuts** — Message opens Chat. Call and Video open the corresponding call screen. Plan opens Calendar. The last-date and mood cards open Dates and Us respectively.
- **At a glance** — Review the last outing, both moods, the partner’s note and how recently they updated it. Tap the next plan to open its exact day in Calendar. This card appears only when a plan is upcoming.
- **Bell** — Open the current partner mood alert on demand. It’s a single alert, not a notification history.

### Chat and calls

1. Type a message and send it, or tap a quick reply to send immediately. Options include “Sending you a hug”, “Thinking of you”, “Call you after work?” and “Date night this weekend?”.
2. The outgoing bubble appears immediately. Typing starts after about 0.9 seconds and a scripted reply arrives after about 2.8 seconds. Sending again restarts the delay. On another tab, a brief notice announces the reply.
3. The conversation also records mood changes, love gestures and completed call durations. The composer keeps a draft while switching tabs in the same session.
4. Start voice or video from Home or Chat, or voice from a mood alert. After about 2.4 seconds the calling screen starts a timer. Toggle Mute or Speaker, then End to return. Ending before the timer starts leaves no call entry. No audio or video is transmitted.

### Dates

- **Set a rhythm** — Choose Weekly, Every 2 weeks or Monthly. The demo uses 7, 14 or 30 days. The last outing determines the next due date and the On track or Overdue badge.
- **Find an idea** — Select All or a category below. Each card shows a description and available cost, location or duration details. Surprise us chooses from ideas whose titles aren’t already upcoming.
- **Schedule** — Tap Plan → choose day and time → Add to our calendar. The date appears in Calendar and Coming up. An already planned idea links to Calendar. Cancel removes the event.
- **Log a completed date** — Choose We went on a date → enter place and day → Save date. Today and past dates are allowed. The latest outing updates the counter. Older outings go into history without moving the counter backwards.

| Category | Built-in ideas |
| --- | --- |
| Food | Rooftop dinner, Cooking class |
| Creative | Sip and paint, Pottery workshop |
| Active | Bowling night, Karaoke duet |
| Chill | Beach picnic, Cinema date, Spa day for two, Game night in |

**Planning and logging are separate.** Logging creates a completed calendar entry. It doesn’t convert an existing plan, so both entries can appear on the same day. Completed outings are excluded from upcoming plans.

### Calendar and reminders

1. Move between months or return to Today. Select a day to view its events. Dots distinguish plans for you, your partner or both. These labels don’t restrict access.
2. Tap Add → enter a title and day → optionally set a time → choose who it’s for → optionally check This is a date → Save. Without a time, the event is all day.
3. The calendar selects the saved day. Upcoming dates also appear in Dates. Home shows the earliest eligible event. Earlier timed events today drop out of the upcoming list when it’s recalculated.
4. Remove an event from its day. To change its details, remove and recreate it. There’s no invitation, approval or rescheduling workflow.
5. Choose Add reminder → enter a title and optional details → save. Toggle the reminder or delete it. Details are free text. No alarm or push notification is scheduled.

### Us, moods and daily questions

- **Update your mood** — Choose Happy, Loved, Calm, Tired or Stressed. A change updates the selected mood and adds a Chat entry. The alert switch controls incoming alerts, not the visibility of your own mood.
- **Try the receiving side** — Settings → Show Tolu changing mood generates a different mood and note, then records the change in Chat. With alerts enabled, a banner offers Call, Send a hug, Leave a note or Dismiss. A hug sends a preset message. A note opens Chat with the input focused. With alerts off, a brief status message replaces the banner.
- **Daily question** — Enter up to 240 characters → Share my answer → see your answer and a waiting state → read both answers after about 3.5 seconds. A refresh resumes the pending reply for that day. The partner answer is scripted. There’s no answer editor.
- **Memories and relationship cards** — Scroll through sample memories. The streak and love languages are display-only examples. Date ideas opens Dates. Playlist opens the track list.
- **Face ID lock** — Enable the switch, reload and tap to simulate scanning. The lock covers the app until the simulation finishes. It provides no biometric authentication.

### Playlist

Open the Home player artwork or **Us → Playlist**. Add a song title and optional artist, see who added each track, select or remove tracks, and toggle playback. Home also has Next and a progress bar. The player advances automatically and loops through the list. Playback is silent.

### Settings and reset

Open the gear on Home or Us. Edit both names and the relationship start date, then Save changes. Sample text and memories can still contain the original names. Settings also contains the mood simulator and Reset all data. Confirming reset restores the sample couple, clears drafts and cancels pending simulated replies. Cancelling leaves the data intact.

## Shared components and implementation

| Component | Where to find it | Responsibility |
| --- | --- | --- |
| App shell | [index.html](index.html), [Lovas.html](Lovas.html) | Main entry point and legacy redirect |
| Screen renderers | [app.js](app.js) · `home`, `chat`, `dates`, `calendar`, `us` | Build each tab from current data |
| Navigation | `navBar`, `go`, `popstate` | Active tab, URL hash and browser history |
| Six bottom sheets | `sheet` | Plan an idea, add an event, add a reminder, log an outing, manage the playlist or change settings |
| Two inline forms | `chat`, `us` | Send a message or submit the daily answer |
| Overlays | `alertBanner`, `callScreen`, `lockScreen`, `toast` | Mood actions, simulated calls, simulated unlock and short feedback messages |
| Controls | `ic`, `icFill`, `sw`, [styles.css](styles.css) | SVG icons, switches, buttons, chips, segmented selectors, cards, avatars, fields, bubbles and progress bars |
| Interaction handlers | `A`, `F` | Dispatch button clicks through `data-a` and form submissions through `data-f` |
| Saved state | `S`, `seed`, `load`, `save` | Profile, preferences, moods, last date, events, reminders, chat, playlist, selected track and answers in browser storage under `lovas-v1` |
| Temporary state | `T`, `initialUI` | Selected day, month, filters, drafts, overlays, call controls, playback progress and unlock state |
| Rendering and timers | `render`, `commit`, `tick`, `send`, `resumeAnswer` | Refresh views, preserve form values, update clocks and simulate responses |
| Visual assets | [couple.png](couple.png), [fonts](fonts/), [styles.css](styles.css) | Sample anniversary image, local fonts, light theme, phone frame, safe-area spacing and reduced-motion styles |
| Regression test | [tests/demo.test.cjs](tests/demo.test.cjs) | Chromium walkthrough covering fonts, navigation, calls, chat, date logging, answer recovery, reset and failed saves |

Sheets close with the close button, backdrop or Escape. Escape can also dismiss a mood alert. If storage fails, the app warns that changes are unsaved. Reloading may lose those changes. See the [README](README.md) for preview and test instructions.

## Flow index for implementation and testing

Each row maps a user journey to its click handlers in `A` and submit handlers in `F` inside [app.js](app.js). A dash means the flow has no form submission.

| Journey | Click handlers | Form handler | Result to check |
| --- | --- | --- | --- |
| Navigate between screens | `go` | — | Selected tab and URL agree |
| Open or dismiss a bottom sheet | `sheet`, `closeSheet`, `backdrop` | — | Dismissing without submitting leaves saved data unchanged |
| Send affection | `love` | — | Chat records a system entry |
| Write or choose a message | `quick` | `send` | Outgoing bubble, typing state and simulated reply |
| Make a call | `call`, `mute`, `speaker`, `endCall` | — | Connected calls leave a duration in Chat |
| Share a mood | `myMood` | — | Us, Home and Chat reflect the change |
| Receive or dismiss an alert | `toggleNotify`, `simulate`, `showAlert`, `closeAlert` | — | Simulated changes respect alert preferences. The bell opens the alert manually |
| Respond to an alert | `hug`, `note`, `call` | `send` for a typed note | A hug sends immediately. A note opens the composer. Call starts a voice call |
| Answer the question | — | `answer` | Waiting survives a refresh and the simulated answer appears |
| Find and plan a date | `filter`, `surprise`, `sheet` | `plan` | Future date appears in Coming up and Calendar |
| Track outings | `freq`, `sheet` | `log` | Frequency changes the due status. Logging an older outing preserves the latest date |
| Browse the calendar | `month`, `pickDay`, `goToday`, `openDay` | — | Home’s next plan opens the corresponding calendar day |
| Manage a plan | `sheet`, `delEvent` | `event` | Adding or deleting updates the selected day and relevant upcoming lists |
| Manage reminders | `sheet`, `toggleRem`, `delRem` | `reminder` | The saved list reflects additions, switch changes and removals |
| Manage the playlist | `sheet`, `play`, `nextTrack`, `playTrack`, `delSong` | `song` | The mini player reflects track selection. Deleting the last song stops playback |
| Personalize the demo | `sheet` | `settings` | Home reflects the saved names and relationship date |
| Try the lock | `toggleLock`, `unlock` | — | Reloading with the lock enabled shows the simulated scan |
| Restore sample data | `reset` | — | Cancel preserves changes. Confirm clears local edits and pending replies |
