# Browser tools for this project

The browser-automation skill is installed locally. The browser workflow for this project uses Playwright CLI via `npx --yes --package @playwright/cli@0.1.27 playwright-cli`. For a project-local browser cache, set `PLAYWRIGHT_BROWSERS_PATH="$PWD/output/playwright/browsers"` in the shell before installing or launching Chromium.

Start the Vite site with `npm run dev` and use the URL it prints. Browser screenshots and temporary checks can go under the ignored `output/playwright/` directory.
