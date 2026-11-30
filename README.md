[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kreutzx/two-player-fighting-game/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/kreutzx/two-player-fighting-game/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# EMBER CLASH ARENA — 8 fighters, 64 moves with frame data, 5 stages, an 8-rung CPU ladder, training room with live hitboxes

A complete two-player fighting game that runs offline in desktop Chrome from
static files — no build step, no network request, no external assets. All art
is drawn in code and all sound is synthesized with WebAudio.

**The roster (8).** Pyra the Ember Knight, Volt the Storm Rogue, Bruma the
Tide Warden, Kestrel the Sky Archer, Onyx the Grave Brawler, Mira the Mirage
Dancer, Gorath the Ash Brute, Lumen the Dawn Paladin. Each carries its own
stats — walk speed ×0.80–×1.25, power ×0.85–×1.30, reach ×0.90–×1.15 — and its
own special: Ember Bolt fireball, Storm Dash slash, Tidal Wave, Triple Gale
(3 projectiles), Tombstone Upper (launching uppercut), Mirage Step, Magma
Hurl, Dawn Lance. Pick on the select screen: P1 with A/D, P2 with ←/→.

**The moves (8 per fighter = 64).** Jab (4f startup, 64px, 5 dmg), Heavy Kick
(11f, 96px, 12), Low Jab (5f, 58px, 4 — down + jab), Sweep (10f, 84px, 9,
launches — down + heavy), Air Jab (4f, 60px, 5), Air Heavy (9f, 88px, 11),
Special (50 meter, the fighter's own tool above), Super (100 meter — the same
tool at ×1.7 damage with its own name: Inferno Barrage, Tempest Rush,
Maelstrom, Gale Salvo, Catacomb Crash, Phantom Waltz, Volcano Fall,
Judgement Ray). Block beats strikes for 1 chip damage. Hits freeze the action
for 4–12 frames of hit-stop, sparks burst, and a combo counter tracks strings.

**The modes (3).** Versus: best of 3 rounds, 60 seconds on the clock, round
pips and meter bars on the HUD, a K.O. banner and a match winner. Ladder
(press 2): eight CPU rungs of rising difficulty — faster reactions, more
blocking, heavier mix-ups — ending in a shadow champion who mirrors your own
fighter at ×1.15 power. Training (press 3): a standing dummy, no K.O., and
live hitboxes — white body boxes, red attack boxes, yellow projectile boxes.

**The stages (5).** Ember Dusk, Sunken Tide, Ashen Foundry, Frostbite Pass,
Dawn Court — the arena rotates every round and every ladder rung.

**Controls.** Player 1: A/D move, W jump, S block/down, F jab, G heavy,
H special/super. Player 2: arrow keys + J/K/L. Keys 1/2/3 pick the mode on
the select screen. Click or any attack key starts the fight.

**Play it.** Serve `game/` with any static server (`node serve.ts`, then
http://localhost:8080) and open `game/index.html`.

**Files.** One module per system under `game/src/`: `config.js` (constants
and the stage table), `fighters.js` (the eight characters), `moves.js`
(frame data), `ai.js` (the ladder CPU, eight difficulty rungs), `input.js`
(keyboard), `collision.js` (hitboxes), `audio.js` (synth), `render.js`
(stages, fighters, hitbox overlay), `hud.js` (bars, timer, banners, select
screen), `world.js` (match rules and modes), `shots.js` (deterministic
screenshot scenes), `main.js` (bootstrap). `main.ts` hands the game in with
the make.fun dossier library.

Entry for the [make.fun best two-player fighting game bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200).
