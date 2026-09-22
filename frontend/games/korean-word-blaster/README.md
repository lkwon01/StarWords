# Korean Word Blaster — Flight Academy

A picture-based Korean **listening and speaking** game for a child who cannot read. Run `npm run dev` and open `/games/korean-word-blaster/`. `npm run build` includes a standalone production entry. The game has no authentication, translation, chat, external API, CDN, game engine, microphone or paid purchases.

## Learning loop

1. Launch into a short picture-and-sound discovery for the day. Instructions live behind the optional help button; they are never narrated automatically.
2. Hear Korean and aim the space jet at a matching picture. Five picture choices in every mission; choices never share the same picture.
3. A correct hit fires a laser, pops the target, awards points and coins, and boosts the jet into the next target wave. Mistakes get gentle spoken guidance and a hint after two tries, without taking away coins or points.
4. Correct hits advance automatically, with no speaking popup. Wrong hits play a short low tone and replay the Korean cue so the learner can try again.
5. Finish a short mission for a coin bonus, listening stars and experience. Shop for cosmetic jet colors, engine effects and a robot copilot using earned coins.

Seven day planets follow the survival course: greetings, food, hobbies, family, school/work, health/help, and places/travel. Days introduce six to ten words each (51 total), including tennis, seaweed and Belgium, then asks for two first-try, unhinted recognitions per word on separate appearances. Missed words return; later days include two review words from the previous day. Completing a day reveals Next Day. There are no sentence-building, self-introduction, or full-sentence playback activities. Every round offers five picture choices.

## Controls and accessibility

- Mouse: move to aim, click a picture to fire. Clicking empty space fires harmlessly.
- Touch: tap the picture to aim and fire; no hover, drag, or tiny targets required.
- Keyboard: Tab + Enter, arrow keys + Space, or numbered shortcuts 1–5. A separate Fire button fires at the selected picture. Escape pauses.
- Picture buttons, play/arrow/check/speaker/shop symbols and bundled optional spoken guidance let the child play without reading.
- English meanings are always visible beneath pictures. Korean labels remain optional through the grown-up settings in the footer.
- Sound is required for learning rounds. Muting pauses an active mission; resuming enables sound and replays the interrupted cue. Playback failure leaves an explicit replay control and does not silently grade a visual substitute as listening.
- No timer. All speaking turns wait for the learner. Hiding the page pauses a mission. Reduced motion disables drifting, bursts and laser travel; OS reduced-motion preferences take precedence. Keyboard focus freezes target movement.
- Normal browser zoom and scrolling remain available. Original SVG art keeps the UI lightweight and responsive.

## Rewards and persistence

- Correct picture: 100 points, 10 coins, 20 XP.
- Every third consecutive first-try correct picture: +50 points and +5 coins.
- Continuous flight awards listening rewards only; there is no speaking participation bonus.
- Mission completion: 30 coins and 50 XP.
- Pilot level: `1 + floor(XP / 150)`. No random reward boxes or real-money transactions.
- Stars use first-attempt listening accuracy: one for completion, two at 70%, three at 90%. Hinted matches are not first-try correct.
- Practice earns coins/XP but does not unlock adventure missions or alter their best stars.
- Cosmetic purchases check ownership, price and level; equipping an owned item never charges again. Purchases do not change answer difficulty or scoring.
- `korean-word-blaster:v3` stores per-word recognition counts, wallet, XP, owned/equipped items, best stars, unlocked missions and settings. V2 saves preserve coins, XP, gear and settings but restart course mastery at Day 1. Old v1 reading-game saves preserve sound/motion settings only; their old scores are not treated as new listening progress. V1 data is left intact. Blocked or corrupt storage safely falls back to session play.
- Coins and XP save as earned; recognition counts survive reload while the current round restarts. No personal information is collected.

## Artwork and audio

Original local SVG artwork supplies a textured, shaded planet and stars, a metallic jet, instrument icons and clear picture targets. All sound runs locally. Web Audio synthesizes quiet laser/coin effects; WAV assets supply Korean pronunciation and spoken English meanings, guidance and shop details. Clips load on demand rather than downloading all speech before play.

`content.js` exports `audioEntries` as the recording manifest. `scripts/generate-audio.ps1` regenerates the clips on a Windows machine with Microsoft Heami Desktop (Korean) and Microsoft Zira Desktop (English) voices installed. Generation requires local Windows voice access but is not part of the deployed app.

These are synthetic voices. Fluent Korean speaker review and a real child playtest remain necessary before public release. No claim is made that tapping the speaking check mark proves correct pronunciation.

## Verification

Run `node --test frontend/games/korean-word-blaster/tests/game.test.js` and `npm run build` from the repository root. Tests cover unique picture choices, taught-before-tested content, vocabulary-only content, coin/XP arithmetic, levels, purchase/ownership rules, practice isolation, save migration/recovery, and non-silent WAV assets.

Release checks: physical iOS/Android audio and touch; screen-reader language/focus behavior; OS reduced motion; 200% zoom; repeated rapid taps; pause/mute during prompts and speaking playback; interrupted/failed audio recovery; purchased gear after reload; all 51 vocabulary words; fluent-speaker review; beginner child usability.

Personal recordings can replace individual assets/audio/ko/<word-id>.wav clips; other words retain generated audio. The audio generator skips existing clips by default to preserve recordings. Use -Overwrite only when deliberately regenerating all clips.

## Arcade flight
The jet steers horizontally while stars scroll past and each picture wave approaches. Correct hits trigger a forward boost; the route ship and destination planet reflect vocabulary recognition progress. Correct hits continue directly to the next wave without a speaking popup. Wrong hits give a distinct low tone. Targets never expire. Reduced motion replaces movement with static progress; pause stops flight effects.

Personal voice is installed for 형, 오빠, 언니, 누나, 대구, 안녕하세요, 저, 이름, 미국, 한국, 왔어요. Clip boundaries and source provenance are recorded in scripts/personal-voice.json. The original recording is preserved at the repository root; original generated clips are backed up in .audio-backups (both ignored by Git).

## Editing the appearance

Start with `styles.css`: it is a short index that imports the files in `styles/`.

| File | What to change here |
| --- | --- |
| `base.css` | Colors, fonts, page header and shared page layout |
| `home.css` | Home screen, buttons and day planets |
| `learning.css` | Vocabulary discovery and learning controls |
| `flight.css` | Target bubbles, jet, laser and flight controls |
| `shop.css` | Rewards and the space shop |
| `accessibility.css` | Settings, dialogs, keyboard focus and basic animations |
| `responsive.css` | Home, lesson and shop adjustments for smaller screens |
| `vocabulary.css` | Picture sizes, English/Korean labels and mastery rings |
| `arcade.css` | Star speed, boosts, random target slots and compact game header |

Rules are written one property per line. Keep the imports in their current order: later responsive and arcade rules intentionally refine shared styles. Asset paths inside these files start with `../assets/` because the stylesheets are one folder deeper. Vite combines the imports in the production build.

The second recording supplies 50 words, including 중학교 (middle school). All 51 Korean vocabulary clips now use personal recordings; 한국 retains its clip from the first recording. English guidance and sound effects remain unchanged.

Seaweed (김) uses the personal recording identified by the user in the former Music clip. Music (음악), Game (게임), and Swimming (수영) use the personal clips identified by the user. Movie (영화) uses the dedicated Koreanvoicemovie.m4a personal recording, trimmed to 1.47–2.44 seconds. Like and What retain their confirmed correct recordings. The personal-voice.json manifest reflects this assignment.
