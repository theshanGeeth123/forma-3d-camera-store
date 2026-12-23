# Forma Camera & Studio

A portfolio storefront and studio reservation system built with React, TypeScript, Vite and Three.js. All 32 products, 64 studio stills, 13 editorial photographs, environment maps and fonts are included locally.

## Run locally

Use Node.js 24 LTS with npm, or Node.js 22.13+ on the 22.x line. Extract the ZIP, open a terminal inside the folder containing package.json and run these commands.

```sh
npm install
npm run dev
```

Open the local address printed by Vite. Stop the server with Ctrl+C. No API key, external database or Blender installation is needed to use the store. Opening the HTML directly from the file system will bypass the API and asset loader.

| Command | Purpose |
| --- | --- |
| npm test | Check loading, rotation, zoom, panning and resizing for all 32 products and exercise the API in memory |
| npm run build | Type-check, build the client and bundle the hosted Worker |
| npm run preview | Review the built client with the local SQLite adapter |
| npm start | Serve the built client and the local API on 127.0.0.1 port 8080 |
| npm run models | Recreate all GLBs, including material groups and mechanical parts |
| npm run db:generate | Generate a new migration after editing the schema |

## Walkthrough

1. On Home, choose one of three cameras, change its finish, drag to orbit and use the angle menu to inspect the back and top. Use the expand icon for full-screen inspection.
2. Scroll through the engineering sequence. The numbered buttons explain the exploded parts. The camera reassembles as you continue to the product collection. Use the arrows to revisit a step or jump to the collection.
3. Open Shop to filter equipment, save items or open a quick view. Use the 3D Showroom selector to load any product. On a product page, select Photos for the front and rear studio shots of the standard version. Switch back to 3D for the current finish and fitted lens.
4. Pick a body and an F lens. The selected kit price includes that lens. Adding the kit to the bag preserves the configuration and quantity. Buy now takes just that selection to checkout. The comparison table shows standard kits.
5. Use sample data for checkout, studio reservations, the newsletter, contact form and profile. Open My account to see receipts, cancel a session, view enquiries or remove a subscription. Slots use UTC and can be reserved from tomorrow through the next 182 days.

### Viewer controls

Drag to orbit, use the plus and minus buttons to zoom, and Shift-drag or select the hand to pan. The circular arrow restores the studio view. In full screen, use wheel zoom or pinch with two fingers. On a focused canvas the arrow keys rotate, + and − zoom and 0 resets. Press Escape to close a dialog. Vertical swipes outside full screen remain available for normal page scrolling.

The initial image is a high-resolution Cycles render of the same assembly. The interactive scene loads the compressed meshes directly. The renderer uses physical materials, studio reflections and procedural bump textures. The blue and green lens-coating reflections include authored vertex colours. Orbiting, zoom, body finishes, focus, optical extension and part separation all operate on three-dimensional geometry. Product cards keep the standard studio still until inspection is requested.

The renderer loads one assembly per visible viewer. It caches up to eight raw models, budgets the number of rendered pixels, lowers resolution during movement and pauses offscreen. If WebGL 2 is unavailable it uses a depth-buffered CPU triangle renderer on demand. The fallback uses simpler shading and disables ambient motion to conserve resources. A studio still remains available if loading fails. Reduced motion disables idle movement, smooth scrolling and nonessential transitions. Scroll chapters switch directly between their representative poses.

## Project guide

| Area | Location |
| --- | --- |
| Routes, navigation, theme and global motion | src/main.tsx, src/style.css, index.html |
| Photography and product data | src/catalog.ts, src/gear.json, src/captions.json |
| Storefront, home story and configurator | src/Home.tsx, src/Products.tsx |
| 3D interaction, real-time renderer and CPU fallback | src/Viewer.tsx, src/engine.ts, src/software.ts |
| Shared UI and device preferences | src/ui.tsx, src/store.ts |
| Studio, photography and commerce | src/Services.tsx, src/Commerce.tsx |
| Validated request handlers, local adapter and Worker | server/ |
| SQLite and D1 migrations | drizzle/ |
| Procedural geometry and rendering tools | scripts/ |
| Production artefacts | dist/client and dist/server/index.js |

The renderer uses Three.js directly inside a React lifecycle so that the GPU and CPU paths share the same scene graph. Zustand stores the cart, selected configurations, comparison and wishlist on this device. GSAP ScrollTrigger, Lenis and Framer Motion handle scroll choreography, navigation and feedback. Responsive CSS variables define both themes.

## Deployment

### Single Node host

1. Install the full dependency set with `npm ci --include=dev` and run `npm test` and `npm run build`. Keep the source, package files, dependencies, drizzle directory, public assets and build on the host. The standalone adapter uses the tsx runtime.
2. Set HOST and PORT in your process manager as needed. Start the application with `npm start` from the project root. For container hosting use HOST=0.0.0.0 and bind PORT to the port assigned by the provider.
3. Route your HTTPS domain to that process. Use a persistent, writable .local directory for forma.sqlite. The first start applies the schema. Keep one Node service instance per database file and back it up before applying later migrations. Keep the project directory outside the public web root.
4. Check /product/x1, /showroom, a reload on /checkout and a test reservation in /account. Local accounts are browser-specific. Losing the cookie removes access to that local history.

### Managed Worker

The private deployment uses dist/server/index.js with dist/client as its static assets and a managed D1 binding named DB. Apply the ordered migrations in drizzle before serving the Worker. The private host supplies a trusted authenticated user ID. Do not expose this adapter directly to arbitrary client-supplied identity headers. For another Worker host, integrate its verified identity provider in server/worker.ts, bind static files as ASSETS and make the Worker responsible for API paths and SPA fallbacks. The project ZIP contains no managed-site identifiers or credentials.

A static-only host can serve the visual client, but the account, checkout, contact, subscription and booking paths require the API. Use one of the full deployment options above.

## Demo boundaries

Forma is a fictional brand. Names, USD prices, stock quantities, specifications, ratings and testimonials are illustrative. The products are original design studies and are not manufacturing drawings. Orders are recorded and server-priced against the catalogue. They do not take payment, ship equipment, decrement global inventory or send email. The store does not request card details. Reservations enforce a unique slot in the demonstration database. Newsletter and contact submissions are saved to the current account. There is no external mailing list or message forwarding.

For a real shop, connect a payment provider with verified server callbacks, inventory and fulfilment, tax and delivery rules, a production identity provider, consent and retention settings, email delivery and studio calendar integration. Replace the demo catalogue and reviews with verified business data. Keep credentials on the server.

## Asset source and regeneration

The supplied meshes are ready to use. Run `npm run models` only when editing the industrial designs. The generator writes the original geometry to .local/models, then gltfpack compresses it into public/models with Meshopt. Bodies and lenses share a millimetre coordinate system with an F mount at the origin and the optical axis along +Z. The named groups remain independent for the exploded view. Run `node scripts/textures.mjs` to regenerate the three studio maps.

Optional product still rendering requires Blender with Cycles and glTF import support. After regenerating models run `blender -b -P scripts/studio.py` from the project root. It renders the X1 and 50 mm lens into .local/renders. Set the ITEMS environment variable to a space-separated list such as `x1:50 n2:zoom air:35`. The W, H, A, P, N, FILL, Q, L and OUT environment variables select width, height, camera yaw and pitch in radians, samples, framing, quality, focal length and destination. The standard product photos and rear views are already included.

See [photo credits](public/photos/sources.md), [Inter licence](public/Inter-LICENSE.txt), [lettering licence](public/Lettering-LICENSE.txt) and [library notices](public/Third-party-notices.txt). Editorial examples illustrate genres. They were taken by the named photographers with their own equipment. They do not imply an endorsement of Forma. Check third-party rights for any future commercial campaign.

