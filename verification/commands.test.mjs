import assert from 'node:assert/strict';
import { test, before, after } from 'node:test';
import { chromium } from 'playwright';

let browser;
before(async () => { browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined }); });
after(async () => { await browser?.close(); });

async function demo(t) {
  const page = await browser.newPage();
  t.after(() => page.close());
  await page.addInitScript(() => {
    window.writes = [];
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText(text) { return new Promise((resolve, reject) => window.writes.push({ text, resolve, reject })); }
    } });
  });
  await page.goto(new URL('../skills/anui/demo/index.html?rm&lang=en', import.meta.url).href);
  return page;
}

test('latest clipboard receipt determines feedback and both controls send actual text', async t => {
  const page = await demo(t);
  const css = page.locator('#copy');
  const errors = [];
  page.on('pageerror', err => errors.push(err.message));
  await css.evaluate(b => { b.click(); b.click(); });
  assert.equal(await css.textContent(), 'Copy CSS');
  await page.evaluate(() => { writes[1].reject(new Error('unavailable')); writes[0].resolve(); });
  await page.waitForFunction(() => document.querySelector('#copy').textContent === 'Copy failed');
  const code = page.locator('#code-block .cp');
  await code.evaluate(b => b.click());
  const sent = await page.evaluate(() => writes.map(w => w.text));
  assert.equal(sent[0], await page.locator('#css').textContent());
  assert.equal(sent[2], await page.locator('#code-block [data-copy-line]').allTextContents().then(x => x.join('\n')));
  assert.ok(sent[2].includes('\n') && !sent[2].includes('<span'));
  await page.evaluate(() => writes[2].resolve());
  await page.waitForFunction(() => document.querySelector('#code-block .cp span').textContent === 'Copied');
  await page.waitForFunction(() => document.querySelector('#copy').textContent === 'Copy CSS');
  assert.deepEqual(errors, []);
});

test('prompt survives redraw and chooses the clicked or active suggestion', async t => {
  const page = await demo(t);
  const ta = page.locator('#prompt-bar textarea');
  await ta.fill('Keep this draft');
  await page.locator('#prompt-bar .dict').evaluate(b => b.click());
  assert.equal(await ta.inputValue(), 'Keep this draft');
  await ta.fill('@');
  const second = page.locator('#prompt-bar [data-i="1"]');
  const selected = await second.locator('span').nth(1).textContent();
  await second.evaluate(b => b.click());
  assert.equal((await ta.inputValue()).trim(), '@' + selected);
  assert.equal(await ta.getAttribute('aria-activedescendant'), null);
  await ta.fill('@nomatchxyz');
  await ta.press('ArrowDown');
  assert.equal(await ta.getAttribute('aria-activedescendant'), null);
  await ta.fill('@');
  await ta.press('ArrowDown');
  assert.equal(await ta.getAttribute('aria-activedescendant'), 'pb-o1');
  await ta.evaluate(el => {
    el.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
  });
  assert.equal(await ta.inputValue(), '@');
});

test('one approval card records only the first decision', async t => {
  const page = await demo(t);
  await page.locator('#run').evaluate(b => b.click());
  await page.waitForSelector('#apprSlot [data-a="no"]', { state: 'attached' });
  await page.evaluate(() => {
    const card = document.querySelector('#apprSlot');
    card.querySelector('[data-a=no]').click();
    card.querySelector('[data-a=ok]').click();
  });
  await page.waitForFunction(() => document.querySelector('#thinkLbl').textContent === window.T('已停止'));
});
