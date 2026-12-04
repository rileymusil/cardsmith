# CardSmith

A story-driven deckbuilder RPG with timing-based weapon strikes, crafting, and a hand-drawn (well, code-drawn) pixel world.

**Play:** https://rileymusil.github.io/cardsmith/

## Controls
- Click or tap cards to play them, or press `1`–`9`.
- `W` swings your weapon. Hit Space, click or tap when the marker is in the green.
- `E` ends your turn.

## Development
```bash
npm install
npm run dev     # local dev server
npm test        # engine and content tests
npm run build   # production build into dist/
```

Built with Vite, React, TypeScript and zustand. All art is procedural pixel art drawn on canvas and all music is a WebAudio chiptune synth, so there are no image or audio assets.

Saves live in your browser's localStorage. Use Settings to export or import a save file.

Deploys to GitHub Pages from `main` via `.github/workflows/deploy.yml`.
