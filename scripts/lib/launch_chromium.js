/**
 * Launches Chromium for the browser-based scripts.
 *
 * Playwright ships its own build, but CI images and containers often only have a
 * system Chromium; CHROMIUM_PATH points at that one. Honouring it everywhere
 * means a script that works with `npx playwright install` also works without it.
 */
const { chromium } = require('playwright');

function launchChromium(overrides) {
  const options = Object.assign({ headless: true }, overrides || {});
  if (process.env.CHROMIUM_PATH) options.executablePath = process.env.CHROMIUM_PATH;
  return chromium.launch(options);
}

module.exports = { launchChromium };
