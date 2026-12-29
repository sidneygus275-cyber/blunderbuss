# Blunderbuss

Chess where every capture is a shootout.

You play normal chess moves. When one piece takes another, both drop into an arena and fight it out in first person. Whoever survives keeps the square.

Built for a Galaxy S24 Ultra first. It also plays on a computer with a mouse and keyboard or a gamepad.

## What's in it

- **The Long War**: a ten-battle story campaign on phone-shaped boards, from gunpowder to the edge of the board. Every battle has its own place, its own rule and a named boss
- **The Forge**: shattered pieces drop scrap, which buys upgrades. Each piece's gun, armor and trick upgrade separately, and every step changes how it looks and fights
- **Skill trees**: each piece can unlock two completely different weapons (a flamethrower, a lance, a church bell, a sawblade launcher and eight more), a final form for each, and a second trick. Eight items go on any piece. Test it opens a practice duel before you buy
- **Living pieces**: every piece has its own walk and its own finishing move, and breaks into real chunks
- **Smash**: a quick mode with real chess rules, check and checkmate. No duels, every capture is a finishing move
- **Be a piece**: play from one piece's eyes on the board. If it falls, you lose
- **Health that lasts**: every piece has a health bar on the board. Damage stays after a duel and heals 3% a move
- **The attacker's edge**: the defender is caught reloading, and the attacker hits 20% harder. In simulated even duels the attacker wins about 62%
- **Online play**: two people, two phones. Levels, final forms and items show but don't count. Weapons and tricks do
- **Two players, one screen**: split screen, from opposite ends of a phone or side by side at one keyboard
- **Quick game**: a full board against the computer

In games with duels there's no checkmate. Kings can be attacked at any time, and they shoot back.

## Run it

There's no build step.

```
python3 -m http.server 8000
```

Then open http://localhost:8000. Three.js and the fonts load from a CDN, so you need to be online.

## Online play

The version hosted on claude.ai uses the connection that site provides. Everywhere else, including the Android app, the two players connect straight to each other over WebRTC. PeerJS's free public server introduces them. The two kinds of game can't join each other.

Players in a direct game can see each other's IP address, as in any peer-to-peer game.

## Controls

| | Touch | Keyboard and mouse | Gamepad |
|---|---|---|---|
| Move | Left thumb | WASD | Left stick |
| Aim | Right thumb | Mouse | Right stick |
| Fire | Automatic when lined up. Turn auto-fire off for a red fire button | Click | Right trigger |
| Aim down sights | Target button | Hold right click | Left trigger |
| Dash | Double arrow button | Space | A or B |
| Trick | Piece button | E, Q or Shift | Y, LB or RB |
| Reload | Circle button | R | X |
| Pause | Pause button | P, or Esc | Start |

F is full screen. If the browser won't let the game hold the mouse, aim with the pointer and push it to the edge of the window to keep turning.

With two players at one keyboard, the first uses WASD and the second uses the arrow keys: up and down walk, left and right turn, comma and period sidestep, Enter dashes, right Shift is the trick and / reloads. The second player's gun fires by itself. A gamepad can take the second seat instead.

## Files

| File | What it does |
|---|---|
| `rules.js` | Chess rules and the computer's chess brain |
| `art.js` | The halftone print look, palettes and piece models |
| `arsenal.js` | The skill trees: every unlockable weapon, trick and item, and their models |
| `armory.js` | Every gun, suit of armor and gadget, at all five levels |
| `progress.js` | Story, campaign, scrap and upgrades |
| `duel.js` | The shooter: arenas, weapons, bots, online duels |
| `net.js` | Keeps two players' games in step |
| `direct.js` | Phone-to-phone connection for the app |
| `menu.js` | The slow-motion battle behind the title |
| `forge.js` | The Forge's 3D stage |
| `stage.js` | The scenery around each campaign battle |
| `war.js` | The campaign's ten rules and ten bosses |
| `logo.js` | The 3D title logo |
| `alive.js` | How pieces walk, finish each other and break |
| `sound.js` | Every sound effect, voice and tune, worked out in code |
| `game.js` | Screens, board, controls and the main loop |

All models, sounds and effects are made in code. There are no image, audio or model files.

## Android app

`android/` wraps the game in a small full-screen app that works offline, with online play when you have a connection. `android/build.sh` lists the tools it needs and builds a signed APK with your own key.

The app bundles Three.js and PeerJS (both MIT) and the fonts Dela Gothic One and Zen Kaku Gothic New (SIL Open Font License). Their licenses are in `android/licenses/`.

## One file for a computer

`pc/build.py` packs the game, Three.js, PeerJS and the fonts into a single HTML file. It opens with a double click and works offline. Online games from that file can connect with the Android app.

## Tests

`node test/perft.js` checks the chess rules against known move counts. `node test/contrast.js` checks that both armies stand out on every board. `node test/sounds.js` bakes every sound, checks it and writes them out as WAV files. `test/fake_room.js` stands in for the online connection, with lag, so two local tabs can play each other.
