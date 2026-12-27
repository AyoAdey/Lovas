const { test } = require('node:test');
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');

test('Lovas demo', async t => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' });
  page.setDefaultTimeout(6000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const nav = tab => page.click('nav [data-t="' + tab + '"]');
  const state = () => page.evaluate(() => JSON.parse(localStorage.getItem('lovas-v1')));
  const answer = async () => {
    await page.fill('#answer', 'An afternoon together');
    await page.click('[data-f="answer"] button');
  };
  await page.goto(process.env.DEMO_URL || pathToFileURL('Lovas.html').href);
  await page.waitForSelector('.brand');
  assert.equal(await page.evaluate(async () => {
    await Promise.all([...document.fonts].map(f => f.load()));
    return document.fonts.size;
  }), 5);
  await nav('chat');
  await page.click('[data-k="voice"]');
  await page.click('[data-a="endCall"]');
  await page.fill('#chat-input', 'Hello');
  await page.press('#chat-input', 'Enter');
  await page.waitForFunction(() => JSON.parse(localStorage['lovas-v1']).ri === 1);
  await nav('dates');
  await page.click('[data-s="log"]');
  await page.fill('#l-place', 'Finished picnic');
  await page.click('[data-f="log"] button');
  assert.equal((await state()).events.at(-1).completed, true);
  await nav('home');
  assert.doesNotMatch(await page.innerText('[data-a=openDay]'), /Finished picnic/);
  await nav('calendar');
  assert.match(await page.innerText('main'), /Finished picnic/);
  await nav('us');
  await answer();
  await page.reload();
  await page.waitForFunction(() => Object.values(JSON.parse(localStorage['lovas-v1']).answers)[0].theirs);
  page.on('dialog', dialog => dialog.accept());
  async function reset() {
    await page.click('[data-s="settings"]');
    await page.click('[data-a="reset"]');
  }
  await reset();
  await answer();
  await reset();
  await page.waitForTimeout(3700);
  assert.deepEqual((await state()).answers, {});
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error('quota'); }; });
  await page.click('[data-a="myMood"][data-m="Stressed"]');
  assert.match(await page.innerText('.toast'), /unsaved/);
  assert.deepEqual(errors, []);
});
