# Happy New Year 2027

A React and TypeScript celebration for Avijit Rana. The scene runs locally with Canvas 2D, CSS and an original Web Audio score. All artwork and application dependencies are served locally. There are no tracking scripts, API keys or backend services.

## Quick start

Open the separate standalone HTML file directly in a modern browser to play offline. To work on the source, install Node.js 22.18 or newer and run these commands from this folder.

```sh
npm ci
npm run dev
```

Open the local address printed by Vite. The usual address is http://127.0.0.1:5173/. On Windows with a restricted PowerShell execution policy, use `npm.cmd` in place of `npm`.

## Build and test

```sh
npm run build
npm test
npm run preview
```

The build type-checks TypeScript and creates `dist/`. Tests load that build. They use Node's test runner, a simulated DOM and mocks for Canvas, Web Audio, orientation-independent layout dimensions, clipboard and fullscreen. They exercise the clock, reveal, reduced motion, interactions and personalization. Run the build again before testing source changes.

To generate a new portable copy after building, run `node portable.mjs`. Pass a filename as an optional argument. The generated HTML contains its own CSS, JS and images. Keep the repository copy of `public/` when working with Vite.

## Experience

- Visitors see the 2026 to 2027 sequence on arrival. Replay starts it again. The last 3.5 seconds before local midnight take priority over previews and replays. The 7 lands at midnight on 1 January 2027 using the visitor's device clock. Once midnight has passed, there is no countdown.
- Click or tap the sky for fireworks. Select a balloon to burst it. Use the sound control to enable music and sound effects. Audio and animation pause while the page is hidden.
- Select **A wish for you** to read the full letter. **Personalize** adds the recipient's name. Avijit Rana remains the sender.
- Hosted pages use a `?to=` URL parameter. Names are visible to anyone with the link. On localhost and in the offline file, sharing sends the greeting text so recipients do not get an inaccessible local address. A public web address is required to share the interactive site with other people.
- The browser may require HTTPS and permission for motion sensors, native sharing and clipboard access. A phone icon appears when tilt requires an explicit permission request. On browsers without document fullscreen, the expand control hides secondary controls. Use the same button to exit.
- Reduced motion shows the finished greeting with a static sky. Canvas-free devices get a text fallback. No music starts until the sound control is pressed.

## Deploy

Netlify can use the included `netlify.toml`. Set the base directory to this folder if it is part of a larger repository. For a manual static deploy, upload the contents of `dist/` to the site root. Vercel can use the Vite preset, `npm run build` and output directory `dist`. Use HTTPS for the best mobile experience.

## Code and assets

| Path | Contents |
| --- | --- |
| src/main.tsx | React shell, countdown, letter and sharing |
| src/time.ts | Local date arithmetic and animation timing |
| src/stage.ts | Rendering, parallax, interaction, playback and visibility |
| src/materials.ts | Sprite coordinates and light effects |
| src/effects.ts | Fireworks, light trails, stars, confetti and particles |
| src/audio.ts | Original melody, chords and synthetic effect sounds |
| src/style.css | Responsive layout, animation and accessible controls |
| public/ | Compressed landscape, lettering, gold numeral and balloon sprites, star icon |
| tests/ | Timing and simulated integration checks |

The live scene uses pre-rendered gold and balloon textures, adaptive pixel and particle budgets, and cached fireworks. Playback targets 60 frames per second during the reveal and 30 during ambient motion. Open dialogs and hidden tabs reduce rendering further. Browser rendering and performance depend on the device. Check the production preview in the target browsers before a public launch, especially iOS fullscreen and motion permission behavior.
