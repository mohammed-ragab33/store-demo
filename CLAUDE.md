# store-demo — client prototypes

This repo is published with GitHub Pages and serves as the place where clients view app prototypes.

- `index.html` (root): the Mizantech store demo. Live — don't modify it unless asked.
- `apps/_template/`: base for new prototypes (phone frame, router, tab bar, sheets, toast). `proto.js` documents the markup conventions.
- `apps/<client-slug>-<rand>/`: one self-contained folder per client prototype. Public link: `https://mohammed-ragab33.github.io/store-demo/apps/<folder>/`
- `scripts/new-prototype.sh <slug> "<name>"`: create a new prototype folder.
- `scripts/check.mjs <dir> [outDir]`: headless check + per-screen screenshots (needs Playwright).

When the user asks for a prototype / mockup / "بروتوتايب" / "نموذج أولي" for a client, follow the `prototype` skill (`.claude/skills/prototype/SKILL.md`) end to end: build → verify → push to `main` → reply with the link and a client message.

Talk to the user in their language (usually Egyptian Arabic).
