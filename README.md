# Gangus Garage

Serve the repository root over HTTP for the static preview. Use #owner for the owner portrait. Phones load the 40.708-second portrait sequence from public/frames/portrait. The static preview cannot save quotes. The full application requires the /api/quotes worker and a D1 database with the supplied schema.

# Sites Vinext starter

Edit `app/page.tsx` to get started. The shadcn/ui components under `components/ui/` are ready to use with Tailwind. Vinext serves the app through the Worker in `worker/index.ts`. The starter needs Node.js 22.13 or newer.

With the Sites plugin, use its setup, install, build, and publish workflow. For standalone development, run these commands from the project root.

```sh
npm run install:ci
npm run dev
```

Run `npm run build` to produce `dist/server/index.js` and copy the hosting manifest into `dist/.openai/`. Run `npm start` to serve the built Worker locally. Edit `.openai/hosting.json` in source when configuring the Site.
