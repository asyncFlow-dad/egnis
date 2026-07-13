import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const url =
  process.env.CAFE24_PRODUCT_URL ||
  'https://tylersong.cafe24.com/product/detail.html?product_no=11&fresh=1';
const localPicker = process.env.LOCAL_OPTION_PICKER
  ? await readFile(new URL('../cafe24/js/option-picker.js', import.meta.url), 'utf8')
  : null;

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
const dialogs = [];

page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => {
  if (message.type() === 'error') errors.push(message.text());
});
page.on('dialog', async (dialog) => {
  dialogs.push(dialog.message());
  await dialog.accept();
});

try {
  if (localPicker) {
    await page.route('**/custom/js/option-picker.js*', (route) =>
      route.fulfill({ contentType: 'text/javascript; charset=utf-8', body: localPicker })
    );
  }

  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#custom-option-picker .option-picker__card');

  await page.locator('.option-picker__card').filter({ hasText: '30개입' }).first().click();
  await page.locator('.option-picker__qty-plus').first().click({ clickCount: 3 });
  await page.locator('.option-picker__complete').click();

  const nativeRow = page.locator('#totalProducts tbody tr').filter({ hasText: '30개입_1' });
  await nativeRow.first().waitFor({ state: 'attached' });
  try {
    await page
      .locator('.option-picker__selected-item')
      .filter({ hasText: '30개입' })
      .waitFor({ timeout: 3000 });
  } catch (error) {
    console.error(
      JSON.stringify({
        nativeRow: await nativeRow.first().evaluate((element) => element.outerHTML),
        compositions: await page.evaluate(() => window.__optionPickerInstance?.compositions),
      })
    );
    throw error;
  }

  assert.match(await nativeRow.first().innerText(), /30개입_1/);
  assert.match(await page.locator('#totalPrice .total').innerText(), /70,500/);

  const quantity = localPicker ? 2 : 1;
  const total = localPicker ? 141000 : 70500;
  if (localPicker) {
    await page.locator('.option-picker__order-plus').first().click();
    await page.waitForFunction(() =>
      document.querySelector('#totalPrice .total')?.textContent.includes('141,000')
    );
  }

  await page.getByLabel('장바구니 담기').click();
  await page.waitForTimeout(1000);
  await page.goto(new URL('/order/basket.html', url).href, { waitUntil: 'domcontentloaded' });

  const basketText = await page.locator('body').innerText();
  assert.match(basketText, /30개입_1/);
  assert.match(basketText, new RegExp(total.toLocaleString('ko-KR')));
  const basketUrl = page.url();

  await page.goto(url, { waitUntil: 'domcontentloaded' });
  await page.locator('.option-picker__card').filter({ hasText: '10개입' }).first().click();
  await page.locator('.option-picker__qty-plus').first().click();
  await page.locator('.option-picker__complete').click();
  await page
    .locator('#totalProducts tbody tr')
    .filter({ hasText: '10개입_1' })
    .first()
    .waitFor({ state: 'attached' });
  await Promise.all([
    page.waitForURL(/\/(member\/login|order\/orderform)\.html/, {
      waitUntil: 'domcontentloaded',
    }),
    page.locator('.xans-product-action a').filter({ hasText: '바로 구매' }).first().click(),
  ]);
  if (/\/member\/login\.html/.test(page.url())) {
    await Promise.all([
      page.waitForURL(/\/order\/orderform\.html/, { waitUntil: 'domcontentloaded' }),
      page.getByRole('link', { name: '비회원구매' }).click(),
    ]);
  }
  await page.waitForLoadState('domcontentloaded');
  assert.match(await page.locator('body').innerText(), /10개입_1/);
  const relevantErrors = errors.filter(
    (message) => !message.includes('net::ERR_UNKNOWN_URL_SCHEME')
  );
  assert.deepEqual(relevantErrors, []);
  assert.equal(dialogs.some((message) => /필수 옵션|오류|실패/.test(message)), false);

  console.log(
    JSON.stringify(
      {
        pass: true,
        url,
        picker: localPicker ? 'local' : 'deployed',
        option: '30개입_1',
        quantity,
        total,
        basketUrl,
        orderUrl: page.url(),
      },
      null,
      2
    )
  );
} finally {
  await browser.close();
}
