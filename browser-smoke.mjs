import assert from 'node:assert/strict';
import { copyFile } from 'node:fs/promises';
import { join } from 'node:path';
import { start } from './fixture-pr-smoke.mjs';
import { activateFixtureChip, noCommentPanel } from '../M1-r1/fixture.mjs';
import { dialog, drag, entered, lines, state, tab } from './oracle.mjs';

const { out, base, head } = JSON.parse(process.argv[2]);
const owner = id => `${tab(id)} [data-document-preview]`;
const shot = (page, name) => page.screenshot({ path: join(out, name), fullPage: true, animations: 'disabled' });
const hold = ms => new Promise(resolve => setTimeout(resolve, ms)); // recording pace, not assertion timing
const quote = 'alpha = 1;\n  return alpha';
const codeSource = 'src/steps.ts:2-3';
const note = 'Please check this return value.';
const editorSource = page => dialog(page).locator('.dic-source');

async function open(page, key, uri) {
  await page.evaluate(() => fixture.ui.tab('A', 'files'));
  await page.locator(`${tab('A-files')} [data-review-open="${key}"]`).click();
  await page.locator(owner(`A-${key}`)).waitFor();
  assert.equal(await page.locator(owner(`A-${key}`)).getAttribute('data-textpreview-url'), uri);
}

async function codeEditor(page) {
  await open(page, 'steps', 'dsh-resource://file/session/A/src/steps.ts');
  await page.evaluate(() => { fixture.ui.appendCode(true); fixture.ui.replace('A-steps'); });
  await page.locator(`${owner('A-steps')} pre.shiki .line > span`).first().waitFor();
  const gesture = { id: 'A-steps', expected: quote, from: [`${lines('A-steps')}:nth-of-type(2)`, 6], to: [`${lines('A-steps')}:nth-of-type(3)`, 14], literal: true };
  await entered(page, gesture, await drag(page, 'code lines 2–3', gesture));
}

async function run(config, located) {
  const cleanup = [];
  let videoPath;
  try {
    const page = await start({ after: fn => cleanup.push(fn) }, config);
    if (located) videoPath = await page.video()?.path();
    await page.evaluate(() => fixture.installReview({ A: ['Please review: '] }));
    await noCommentPanel(page);
    await codeEditor(page);
    if (located) assert.equal(await editorSource(page).textContent(), `Source: ${codeSource}`);
    else assert.equal(await editorSource(page).count(), 0);
    await shot(page, located ? 'after-code.png' : 'before-code.png');
    console.log(located ? `PASS head: original source in code editor: ${codeSource}` : 'PASS base: same code selection and quote, no source line');
    if (located) {
      await hold(1350);
      await dialog(page).getByRole('textbox').pressSequentially(note, { delay: 30 });
      await hold(550);
      await dialog(page).getByRole('button', { name: 'Add comment', exact: true }).click();
      await dialog(page).waitFor({ state: 'detached' });
      const saved = await state(page);
      const chip = saved.A.occurrences.at(-1);
      const sent = await page.evaluate(ref => fixture.source.codec.serialize(ref, new AbortController().signal), chip.ref);
      assert.equal(saved.A.occurrences.length, 1);
      assert.equal(sent, `\n\n### Comment on selected sidebar text\nSource: ${codeSource}\n\n> alpha = 1;\n>   return alpha\n\nMy comment:\n${note}\n\n`);
      await noCommentPanel(page);
      await hold(1000);
      await open(page, 'markdown', 'dsh-resource://file/session/A/docs/review.md');
      await activateFixtureChip(page, chip);
      assert.equal(await editorSource(page).textContent(), `Source: ${codeSource}`);
      assert.equal(await dialog(page).getByRole('textbox').inputValue(), note);
      assert.deepEqual(await state(page), saved);
      await shot(page, 'after-reopen.png');
      console.log('PASS regression: on another preview, the existing chip opens the original source and note; the exact native serialized message keeps that source');
      await hold(1500);
      await dialog(page).getByRole('textbox').press('Escape');
      const paragraph = `${owner('A-markdown')} [data-document-markdown] p`;
      const gesture = { id: 'A-markdown', expected: 'second phrase', from: [paragraph + ' strong', 0], to: [paragraph, 20] };
      await entered(page, gesture, await drag(page, 'rendered Markdown', gesture));
      assert.equal(await editorSource(page).textContent(), 'Source: review.md');
      await shot(page, 'after-markdown.png');
      console.log('PASS edge: rendered Markdown shows only review.md; no directory or line');
      await hold(1550);
    }
    await dialog(page).getByRole('textbox').press('Escape');
    const ended = await page.evaluate(() => fixture.closeReview());
    assert.deepEqual([ended.roots, ended.slots, ended.sources, ended.sends], [0, 0, 0, 0]);
  } finally {
    for (const close of cleanup) await close();
  }
  if (located) {
    assert.ok(videoPath);
    await copyFile(videoPath, join(out, 'walkthrough.webm'));
  }
}

await run(base, false);
await run(head, true);
console.log('PASS isolation: offline fixture; no product server, installed profile, live Send or model call');
