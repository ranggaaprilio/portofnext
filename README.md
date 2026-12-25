# aprilio.dev

Personal portfolio of Rangga Aprilio Utama: a cyberpunk night shift, built with
Next.js, Tailwind CSS and three.js.

| Route | What it is |
|---|---|
| `/` | Landing page. A camera flies through a neon city as you scroll. |
| `/projects` | A city district explored by drone, plus the same projects as a plain list. |
| `/contact` | Social links. |
| `/devtools` | Separate Vite app in `apps/devtools`, served by a rewrite. |

All content is server-rendered HTML. The 3D scenes are lazy-loaded decoration,
and the `/projects` game needs WebGL, a fine pointer and motion enabled.

## Getting started

Needs Node 21.4.0 and pnpm 9.12.1, both pinned in `mise.toml`.

```bash
pnpm install
pnpm dev              # http://localhost:3000
```

`/devtools` returns 404 locally until you run `pnpm build:devtools`.

## Commands

| Command | What it does |
|---|---|
| `pnpm lint` / `pnpm lint:fix` | Check or fix code with Biome |
| `pnpm build` | Build devtools, then the portfolio |
| `pnpm build:portfolio` | Build only the Next.js site |
| `pnpm start` | Serve the production build |

## Where things live

| Path | Contents |
|---|---|
| `app/globals.css` | Colour, radius and panel tokens |
| `app/_components/<area>/` | One folder per page section |
| `app/_components/three/` | Landing page 3D scene |
| `app/_components/projects/data.ts` | All project copy and map positions |
| `app/_components/projects/world3d/` | The `/projects` district |
| `sculta/` | Scripts for the 3D models |
| `public/models/city/` | The exported `.glb` files |

## 3D models

Models are scripts for [Sculta](https://www.npmjs.com/package/sculta-3d), and
the exported files are committed, so a normal build does not need it.

```bash
sculta/build.sh                          # rebuild every model
sculta/build.sh /tmp/previews drone      # rebuild one, with a preview image
```

Sculta is GPL-3.0 and runs through `npx` as a build tool only; it is not a
dependency of the site. Node and material names in the scripts are read by
`landing-models.ts` and `world3d/config.ts`, so rename them in both places.

To add a project: add an entry to `data.ts` on a free city block, write a
`sculta/<name>.sculta` model, and register it in `world3d/config.ts`. Without a
model it shows as an empty lot.
