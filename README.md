<img src="assets/icon.svg" width="64" height="64" alt="">

# Supply Chain Weekly

Yusen Logistics’ sample newsletter pairs a market update with a customer story. The camera flies over the bow to a crosswise orange container displaying the port figures. It then travels underneath the lift and down the center aisle, where a second container opens to reveal the freight savings.

The `voyage` branch adds a navy hull, colored cargo and a moving sea to the same issue as `main`. Both versions keep operator branding off the vessel. The water in [src/scene/ocean.ts](src/scene/ocean.ts) shares the ship camera and can animate independently of the model. The still views in [src/fallback](src/fallback) combine the ship and sea into one image per chapter for browsers without WebGL 2.

## Open the issue

For an offline review, open `dist/Supply-Chain-Weekly.html` directly in a browser after building. The file includes the scripts, fonts, logo and fallback images. Only the link to the original news report needs an internet connection.

For local development use Node.js 20.19+ or 22.12+ and npm.

```sh
npm ci
npm run dev
```

`npm run build` checks TypeScript, builds the static site into `dist/` and creates the standalone copy. Use `npm run preview` to check the production site or `npm run export` to regenerate the standalone copy on its own.

## Prepare the next issue

1. In [src/issue.ts](src/issue.ts), update the issue number, date, edition and cover summary. Put `\n` where a headline should break.
2. Update `market` with a short headline, a number and unit, the comparison, the report text and its source URL. The orange container uses the volume, unit, measure, year, country code and place.
3. Update `customer` and `outcome` with the industry, problem, result and source credits. Use a short amount such as `$1M+` for the reveal. Longer explanations belong in the article sections.
4. Run the local site and check the three chapters in a wide window and a narrow one. Open each article, check its credit and confirm that the cover and closing figures agree.
5. Run `npm run build`. Copy the standalone file to a dated location if you want to keep the previous issue. Each build replaces the contents of `dist/`.

The 3D characters in [src/scene/result.ts](src/scene/result.ts) use `outcome.amount` from the issue. When either figure changes, open `/scripts/result-stills.html` on the local development server and save the updated wide and narrow images in [src/fallback](src/fallback) before building. This keeps the figure up to date for readers without WebGL 2. The export page is only for local development.

## Explore the scene

Scroll, swipe vertically or use the arrow keys to change chapters. Click or tap the model to advance and drag horizontally to inspect it. Home and End jump to the first and last chapters. The index includes a reduced-motion switch. Sound is opt-in. Escape closes the index or article.

The browser uses WebGL 2 when available. Otherwise it shows a rendered view for each chapter and keeps the articles and navigation accessible. The camera follows the original motion study in [src/scene/flight.ts](src/scene/flight.ts). The lift in [src/scene/market.ts](src/scene/market.ts) stands on fixed plates that carry the two columns above the roofs. Lighting and door movement are in [src/scene/stage.ts](src/scene/stage.ts).

## Sample sources

- The Singapore figures come from the [Maritime and Port Authority of Singapore’s 13 January 2026 report](https://www.mpa.gov.sg/media-centre/details/singapore-posts-record-port-performance-in-2025-and-develops-future-readiness-through-industry-collaborations-for-2026).
- The logo and automotive case come from the supplied Yusen Logistics FY25 SCS deck. Slide 30 describes 30 factories and more than US$1 million saved on expedited shipments.
- [Chawan](https://chawanset.com/) informed the typography and camera transitions. The model and animation were built for this project using the supplied white ship image as a visual reference.
- The project-local [browser automation skill](.agents/skills/browser-automation/SKILL.md) comes from [zhaoxuya520/reverse-skill](https://github.com/zhaoxuya520/reverse-skill/tree/b972ad0e90f26d8f044828f004da22a4a585da12). The application has no runtime dependency on it.

Created in [T3 Code](https://t3.codes).
