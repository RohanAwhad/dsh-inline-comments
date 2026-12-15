// Launch-mode adapter for rerunning archived Playwright oracles without opening a window.
// Usage: node --import ./logs/hai-build-loop/headless.mjs --test <reviewer-runner>
import { chromium } from '../../.hai/node_modules/playwright/index.mjs';

const launch = chromium.launch.bind(chromium);
chromium.launch = async (options = {}) => {
  const args = [...new Set([...(options.args ?? []), '--enable-automation'])];
  const browser = await launch({ ...options, args, headless: true });
  let verified = false;
  try {
    const cdp = await browser.newBrowserCDPSession();
    const command = await cdp.send('Browser.getBrowserCommandLine');
    await cdp.detach();
    const flag = command.arguments.find(arg => arg === '--headless' || arg.startsWith('--headless='));
    if (!flag) throw new Error('Expected the test browser to run headlessly.');
    console.log(`Chromium launch verified via CDP: ${flag}`);
    verified = true;
    return browser;
  } finally {
    if (!verified) await browser.close();
  }
};
