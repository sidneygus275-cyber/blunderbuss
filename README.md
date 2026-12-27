# Blunderbuss

Chess where every capture is a shootout.

You play normal chess moves. When one piece takes another, both drop into an arena and fight it out in first person. Whoever survives keeps the square.

Built for a Galaxy S24 Ultra. It also runs on any recent phone or computer browser.

## What's in it

- **The Long War**: a ten-battle story campaign, from gunpowder to the edge of the board
- **The Forge**: shattered pieces drop scrap, which buys upgrades. Each piece has five Marks (Powder, Steam, Chrome, Signal, Void) with new weapons and new tricks
- **Online play**: two people, two phones. Duels are even, so upgrades show but don't count
- **Two players, one phone**: split screen, from opposite ends
- **Quick game**: a full board against the computer

There's no checkmate. Kings can be attacked at any time, and they shoot back.

## Run it

There's no build step.

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Three.js and the fonts load from a CDN, so you need to be online.

Online play uses the `room` connection that claude.ai gives a page, so it only works in the version hosted there. Everything else works anywhere.

## Controls

| | Touch | Keyboard and mouse |
|---|---|---|
| Move | Left thumb | WASD |
| Aim | Right thumb | Mouse |
| Fire | Automatic when lined up, or the red button | Click |
| Aim down sights | Target button | Right click |
| Jump | Arrow button | Space |
| Trick | Piece button | E or Shift |
| Reload | Circle button | R |

## Files

| File | What it does |
|---|---|
| `rules.js` | Chess rules and the computer's chess brain |
| `art.js` | The halftone print look, palettes and piece models |
| `armory.js` | Every weapon and suit of armor, for all five Marks |
| `progress.js` | Story, campaign, scrap and upgrades |
| `duel.js` | The shooter: arenas, weapons, bots, online duels |
| `net.js` | Connects two players |
| `menu.js` | The slow-motion battle behind the title |
| `forge.js` | The Forge's 3D stage |
| `game.js` | Screens, board, controls, sound and the main loop |

All models, sounds and effects are made in code. There are no image, audio or model files.

## Android app

`android/` wraps the game in a small full-screen app that works offline. `android/build.sh` lists the tools it needs and builds a signed APK with your own key. Online play isn't in the app, because it needs the connection claude.ai provides.

The app bundles Three.js (MIT) and the fonts Dela Gothic One and Zen Kaku Gothic New (SIL Open Font License). Their licenses are in `android/licenses/`.

## Tests

`node test/perft.js` checks the chess rules against known move counts. `test/fake_room.js` stands in for the online connection, with lag, so two local tabs can play each other.
