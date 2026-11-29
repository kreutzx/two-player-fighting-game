[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kreutzx/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kreutzx/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Ember Clash — Pyra × Volt · jab / heavy / special + block · best-of-3, 60s rounds · hit-stop, meter & projectiles

A complete two-player fighting game that runs offline in desktop Chrome from
static files — no build step, no network request, no external assets. All art
is drawn in code and all sound is synthesized with WebAudio.

**The fighters.** Pyra the Ember Knight (crimson plate, flame crest) throws the
Ember Bolt fireball; Volt the Storm Rogue (teal leathers, lightning fin) closes
in with the Storm Dash slash. Same three moves, different specials — the
match-up to learn.

**The moves.** Jab is fast (4f startup) and short (64px, 5 dmg). Heavy Kick is
slow (11f startup) and long (96px, 12 dmg). Special costs 50 meter. Block
beats strikes (1 chip damage) and loses to nothing but patience. Hits freeze
the action for 4–9 frames of hit-stop, sparks burst, and the loser is pushed
back.

**The match.** Best of 3 rounds, 60 seconds on the clock, round pips and meter
bars on the HUD, a K.O. banner and a match winner at the end.

**Controls.** Player 1: A/D move, W jump, S block, F jab, G heavy, H special.
Player 2: arrow keys move/jump/block, J jab, K heavy, L special. Click or any
attack key starts the fight.

**Play it.** Serve `game/` with any static server (`node serve.ts`, then
http://localhost:8080) and open `game/index.html`.

**Files.** One module per system under `game/src/`: `config.js` (constants),
`fighters.js` (the two characters), `moves.js` (frame data), `input.js`
(keyboard), `collision.js` (hitboxes), `audio.js` (synth), `render.js`
(stage and fighters), `hud.js` (bars, timer, banners, title), `world.js`
(match rules), `shots.js` (deterministic screenshot scenes), `main.js`
(bootstrap). `main.ts` hands the game in with the make.fun dossier library.

Entry for the [make.fun best two-player fighting game bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
