import { defineConfig } from '@playwright/test';
import project from './playwright.config';

// Use the installed Chrome with the repository's original tests and webServer.
export default defineConfig(project, { use: { channel: 'chrome' } });
