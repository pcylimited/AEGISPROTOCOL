# AEGIS PROTOCOL / 神盾协议

Open **index.html** in Chrome or Edge for offline play. Three.js, the arena and the articulated walker models are included. Select a blue brain, click a priority row to edit it, choose an amber rival, then start the duel. The first matching rule sets movement and stance. Brains have a 36-chip budget.

Pause to step one decision or scrub the part of the duel already played. Reset repeats the seed. The last edited blue brain saves in browser storage when available. Brain exchange can export a JSON revision or load one as an opponent.

## Upload a tank brain / 上传战术

Open **Brain exchange → Upload brain** and select a JSON file exported by the game (up to 10,000 bytes). Check the name and chip cost before choosing **Load into editor**, **Use as rival**, or **Publish upload**. Loading into the editor replaces the active program. Choosing a rival keeps your program selected. Both priority rules and flow graphs support 36 chips.

打开 **战术库 → 上传战术**，选择游戏导出的 JSON 文件。确认战术名称和芯片用量后，可载入编辑器、设为对手，或发布到共享战术库。离线时也可以载入或挑战文件中的战术。

## Publish to GitHub

Place the contents of the publish ZIP at the root of a public GitHub repository, including the hidden `.github` directory. Enable Issues and set **Settings → Pages → Source → GitHub Actions**. A push to the default branch or a manual run of **Publish AEGIS PROTOCOL** builds the ZIP, checks the chip limit and deploys the game. The workflow summary links to the live site. [GitHub Pages publishing settings](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

On Pages, **Publish** and **Publish upload** prepare a public GitHub issue. Choose **Finish publishing on GitHub**, sign in and submit. For a long program the game supplies the JSON to paste into the issue body. Reopen Brain exchange to see new submissions. The gallery reads open issues titled `[AEGIS brain] …`, validates each brain and runs challenges in the browser. Closing the issue removes the brain from the gallery. The included Node server offers direct publication and server-simulated challenges.

To rebuild locally with Python 3 and Node.js, run these commands from the game directory. The repository option configures the Pages gallery. The offline HTML and the source ZIP are written alongside the `dist/site` directory.

```sh
node scripts/check-budget.cjs
python scripts/package.py --repository OWNER/REPOSITORY
```

## Shared brain exchange

With Node.js 18 or newer installed, run **Start Arena.cmd** or run `node server.cjs` in this folder. Open **http://127.0.0.1:4173**. Publish a named brain and click a published revision to challenge it. The server simulates the duel, then the browser plays it with the same rules and seed. At the end, the client compares the result and tick count.

The launcher listens on all IPv4 interfaces. On another device connected to the same LAN, open the printed URL for the host's Ethernet or Wi-Fi adapter. Everyone connected to this server shares the brain exchange. To run a local-only session, set `ARENA_HOST=127.0.0.1` before launch. A specific interface address is also supported. Each shared server has its own revision library. The default library is Documents/CircuitArena/brains. Set `ARENA_STORE` to choose a different directory and `PORT` to change the port. Stop the server with Ctrl+C.

## Prototype rules

One arena, six preset brains and one priority list. AZURE STRIDER (蔚蓝行者) and AMBER STRIDER (琥珀行者) have identical hardware. Both turrets track visible targets automatically. Foundry Court measures 14 by 10 floor squares (42 by 30 simulation units). Cover, spawns and supplies mirror across the central axis. Navigation resolves tied routes in team-relative order. Each floor square spans the planted walker footprint. All thirteen solid obstacles align to the floor grid and rise 2.85 to 3.65 tiles and block hulls, sight and shells. The sensor and cannon share the turret pivot and cover geometry. Shots launch at the muzzle only after the actual barrel line has a clear path to the target hull. Shells travel 36 tiles per second. Walkers advance at 3 and reverse at 2. The frontal shield takes 0.10 seconds to activate. Enemy shield up matches visible, active shields. Four shells fit in the magazine. Both pads restore the full four-shell magazine in one claim. The home pad takes two stationary seconds and the neutral bay takes one. Shields must be down. At 60 seconds a scoring ring activates. Destruction wins first, then ring points and remaining hull break a timeout at 90 seconds.

The prototype uses a restricted set of built-in conditions, including incoming shell and recent block. Ranked matchmaking, accounts, general-purpose memory chips and the campaign are outside this build. The exchange is intended for trusted sessions. The numerical simulation uses a fixed tick. Cross-browser bitwise parity has not been established.

Three.js is distributed under the MIT license in vendor/LICENSE. Walker geometry and arena scenery are generated in view.js.

## Opponent readings

Load Pursuer or add a priority rule. Choose Enemy ammo, equals, 0, Approach and Fire. Keep your own empty-magazine rule higher. Each decision samples enemy HP (0–100), ammo (0–4), and shield cells (0–4, rounded up from 25 charge per cell) while contact is visible. Equal, at most and at least comparisons are available for all three readings. Search follows the last sighting after contact breaks. Reloading the cannon between shots is distinct from refilling an empty magazine at a pad.

## Visual flow editor

Open **Brain editor → Open flow editor**. Existing priority rules expand into conditions and terminal actions. Each decision starts at the Start chip. Pick a condition and drag a Yes or No port onto another chip, or choose its destination in Chip settings. A branch set to Stop holds position with the shield down. Actions run until the next decision. Multiple conditions can share an action. The board rejects cycles and unreachable chips when testing or applying.

Drag Condition or Action from the palette to add a chip. Drag the chip body to move it. Use Step decision or Run trace to preview a draft against the selected opponent and seed. Apply brain saves the wiring and placement for duels, replay, file exchange and online challenges.

To build a pursuit branch, connect **Enemy ammo = 0 → Yes → My ammo ≥ 1**. Send Yes to **Approach / Fire** and No to **Home supply / Hold fire**. My HP, ammo, shield cells and shield charge support numeric comparisons. My shield active and My cannon ready are direct checks. The opponent's numeric readings require sight.
