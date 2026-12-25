Read `README.md` for commands, project structure and the 3D model pipeline, and
`.specify/memory/constitution.md` for the rules every change must follow.

The current design is the cyberpunk redesign, planned in
`specs/003-cyberpunk-redesign/plan.md`. Earlier specs describe work it replaced.

Key constraints:

- Colours come from the tokens in `app/globals.css`. Yellow (`--brand`) is for
  actions, cyan (`--signal`) for data, magenta (`--glitch`) for atmosphere only.
- WebGL code reads its colours from `app/_components/three/palette.ts`; keep it in
  step with `globals.css`.
- three.js is only imported behind the lazy boundaries (`lazy-city-canvas.tsx`,
  `lazy-project-world.tsx`). Never import it from `projects/data.ts`.
- Everything must be readable without JavaScript, WebGL or motion.
- Leave `apps/devtools/` alone unless the task names it.
- `pnpm lint` must exit clean.
