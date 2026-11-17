# Airlock Hero

## Frontend

The React/TypeScript demo lives in [`web/`](./web/). It uses the shadcn-compatible
`web/src/components/ui/` component path, Tailwind CSS, and the `@/*` import alias.

```bash
cd web
npm install
npm run dev
```

The hero uses the supplied jsDelivr video and poster by default. Pass `videoSrc`
and `posterSrc` to [`AirlockHero`](./web/src/components/ui/airlock-spaceship-hero.tsx)
to use local assets.