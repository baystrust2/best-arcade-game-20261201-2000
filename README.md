# Volt Vault

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/baystrust2/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/baystrust2/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**Volt Vault** is a complete, original arcade game that runs offline in a desktop browser from static files. You are a spark-runner in a neon vault: grab the volt cells, chain them into a combo, and dodge the sentinels — or dash straight through them.

## The game

- **One rule, learned in ten seconds** — collect volt cells, don't touch a sentinel. Everything else is mastery: combos, risk, dashes.
- **Scoring that pays for risk** — cells chain into a combo up to ×8; red OVERLOAD cells pay 5× and spawn beside sentinels; dashing through a sentinel smashes it for +50; a near miss pays +25.
- **Escalating patterns** — waves raise the cell quota and add sentinels in three readable kinds: CHASER (homes in), ORBITER (circles the vault), ZIG-ZAG (sweeps with a sine wobble). From wave 3 the border surges: a telegraphed 1.5 s warning, then 3 s of lethal edge.
- **Feel** — same-frame movement and dash, instant restart (R or click), a clear reason for every death ("DESTROYED BY CHASER SENTINEL", "WALL SURGE"), respawn shield, screen shake, particles and floating score popups.
- **Look** — high-contrast neon on a dark violet vault: cyan spark, amber cells, magenta sentinels, a starfield and grid floor. Bold sprites, readable when shrunk.
- **Sound** — synthesised WebAudio effects, no audio files. `M` mutes.

## Controls

| Key | Action |
| --- | --- |
| WASD / Arrows | Move |
| Space / Click | Dash (smashes sentinels, brief invulnerability, 1.2 s cooldown) |
| Enter / Click | Start |
| P | Pause |
| R | Instant restart |
| M | Mute |

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand-in

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the kit's vendored library:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.

---

<sub>Entered on [make.fun](https://make.fun/?ref=zjeq8z4z&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
