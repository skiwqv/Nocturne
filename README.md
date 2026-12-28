# Nocturne

**[Open the live site](https://nocturne.andreus0212.workers.dev)**

A landing and a small shop for a perfume that does not exist. Scrolling takes you through one night: nine in the evening, three scent notes, breakfast, the shop. Then there is a bag and a checkout. The smoke, the glass and the light are computed in the browser. There are no images and no 3D models on the site.

![The first scene: a glass bottle in blue and peach smoke](docs/images/hero.jpg)

| Bergamot, 21:10 | Leather, 07:00 | The shop, 08:00 |
|---|---|---|
| ![Lime smoke bursts out of the open bottle](docs/images/bergamot.jpg) | ![Heavy red smoke sinks around a large bottle](docs/images/leather.jpg) | ![The bottle next to the size picker](docs/images/shop.jpg) |

Built with Nuxt 4, Vue 3, strict TypeScript and raw WebGL2. No Three.js, no animation library, no UI kit.

## How it works

The page position is one number, `progress`, from 0 to 4. Vue turns the scroll into that number and uses it for the text and the clock. The engine uses the same number for everything else: colours, forces, the bottle, the word.

```
app/pages, components, composables   Vue: text, form, bag, scroll
app/content/product.ts               the name, the copy, the prices
app/engine/                          plain TypeScript: no Vue, no Nuxt
```

The bag lives in the browser storage. The checkout checks the form but has no server behind it: nothing is sent, and the page says so.

The canvas sits above the pages in `app.vue`, so the smoke never restarts. Going from the landing to the bag rolls the night forward to the last scene.

Vue and the engine meet in one component, `SmokeCanvas.client.vue`, through four methods: `setProgress`, `setBottleSize`, `puff`, `destroy`. ESLint stops the engine from importing Vue.

Every frame runs seven shader programs:

1. **force** adds swirls, rising smoke, emitters and the push of the cursor
2. **divergence** finds where the air piles up
3. **pressure** (16 times) finds the pressure that would even it out
4. **subtract** applies that pressure, and the flow starts to curl like smoke
5. **advect** lets the flow carry itself
6. **dye** lets the flow carry the colour, and turns the dissolving word into smoke
7. **scene** draws the background, the word, the smoke and the bottle. The bottle is a distance function that rays walk along, with refraction and coloured liquid

## What was hard

**A shader that took 20 seconds to compile.** On Windows the browser translates GLSL to Direct3D. That compiler unrolled the raymarching loops and pasted the glass code four times, once per antialiasing ray. Reading textures with `textureLod` and calling the big functions from one place brought it from 21.6 s to 1.4 s. The rest compiles in the background with `KHR_parallel_shader_compile`.

**Comparing smoke with a mock-up.** Smoke is chaotic: after 120 steps even the prototype does not match itself. So a separate build steps the simulation by hand (`window.__shot`), and I compared the first steps, where a wrong formula shows at once.

**Text over something that is never the same.** Contrast was measured in every scene at several moments. The header dropped to 1.3:1 over bright smoke, so the shader now dims the smoke itself behind the text.

**Things that break.** The engine survives a lost GPU context, frees every texture on resize, lowers the screen resolution on slow GPUs and carefully raises it back. Without WebGL2, or without a real GPU, visitors get a plain page with the same text and shop. With reduced motion the smoke moves only when you scroll.

## Run it

Needs Node 24.15 or newer.

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run lint`, `npm run typecheck`, `npm test` | ESLint, vue-tsc, unit tests |
| `npm run generate` | static build in `.output/public` |
| `npm run preview` | serves that build on port 4173 |
| `npm run test:e2e` | Playwright tests of the build. Run `npx playwright install chromium` once before |
| `npm run generate:screenshots` | build with `window.__shot(progress, steps)` in `.output-screenshots` |

## Deploy

The site is static files on Cloudflare Workers. `NUXT_PUBLIC_SITE_URL` gives social networks the full address of the share image.

```sh
NUXT_PUBLIC_SITE_URL=https://nocturne.<your-subdomain>.workers.dev npm run generate
npx wrangler deploy
```

## Credits

Fonts: [Bodoni Moda](https://github.com/indestructible-type/Bodoni) and [Hanken Grotesk](https://github.com/marcologous/hanken-grotesk), both under the SIL Open Font License. The perfume and the prices are fictional.
