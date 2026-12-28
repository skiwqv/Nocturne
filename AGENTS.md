# Nocturne: rules for the coding agent

One-page landing for a fictional perfume. Portfolio project of a Vue developer. The full spec is `SPEC.md` (in Russian). The approved look and behaviour is `reference/prototype.html`; open it in a browser first.

## How to work
- Work one stage at a time, in the order of `SPEC.md` section 8. After each stage run the checks, summarise what changed, and stop for review. Do not start the next stage unasked.
- The owner has to explain this code in interviews. Prefer the readable solution to the clever one. Explain decisions to him in Russian, in plain words.
- The prototype is the source of truth for look, numbers and shader maths. Port it; do not redesign it. If something has to look different, say so and ask.
- If the spec and the prototype disagree, the spec wins for architecture and the prototype wins for visuals.
- Never report a check as passed unless you ran it. Say what you could not check (real phones, real GPUs).

## Stack
Nuxt 4 (not 3: it reached end of life on 2026-07-31), Vue 3 `<script setup lang="ts">`, strict TypeScript, raw WebGL2, plain scoped CSS. Static output, Cloudflare Workers static assets. Vitest, Playwright, ESLint.

Do not add Three.js, TresJS, GSAP, Lenis, Tailwind, Pinia or a UI kit. The prototype needs none of them. Ask before adding any runtime dependency.

## Code
- `app/engine/` is plain TypeScript: no imports from Vue or Nuxt, no DOM queries outside the canvas it was given.
- No `any`, no `@ts-ignore`, no one-letter names carried over from the prototype except maths conventions (`uv`, `dt`).
- Shaders live in `app/engine/shaders/*.glsl` and are imported with Vite's `?raw`.
- Every WebGL object that is created has an owner that deletes it. `engine.destroy()` leaves nothing behind.
- Per-frame code allocates nothing: reuse typed arrays and objects.
- Site copy, code, commits and README are in English.

## Git
Small commits, one idea each, imperative subject. Never commit `reference/`, `SPEC.md` or secrets. Do not push or deploy without being asked.
