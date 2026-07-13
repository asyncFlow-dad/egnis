import { chromium } from 'playwright';

const BASE_URL = process.env.E2E_BASE_URL || 'http://localhost:7301/';

async function pickPack(page, label, clickCount) {
  await page.locator('.option-picker__card').filter({ hasText: label }).first().click();
  for (let i = 0; i < clickCount; i += 1) {
    await page.locator('.option-picker__qty-plus').nth(0).click();
  }
  await page.locator('.option-picker__complete').click();
  await page.waitForTimeout(250);
}

async function snapshot(page) {
  return {
    customSelected: await page.locator('.option-picker__selected-item').count(),
    nativeRows: await page.locator('#native-selected-body tr').count(),
    disabled30: await page
      .locator('.option-picker__card.is-disabled')
      .filter({ hasText: '30개입' })
      .count(),
    purchaseCount: await page.locator('#purchase-count').textContent(),
    purchaseTotal: await page.locator('#purchase-total').textContent(),
  };
}

async function runViewport(browser, name, width, height) {
  const page = await browser.newPage({ viewport: { width, height } });
  const errors = [];

  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });

  await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#custom-option-picker .option-picker__card');

  const initial = {
    visible: await page.locator('#custom-option-picker').isVisible(),
    cardCount: await page.locator('.option-picker__card').count(),
    gridCols: await page.locator('.option-picker__grid').evaluate((element) =>
      getComputedStyle(element).gridTemplateColumns.split(' ').filter(Boolean).length
    ),
    nativeHidden: await page.locator('#product_option_area .option-picker-native-hidden').count(),
  };

  await pickPack(page, '30개입', 3);
  const afterOne = await snapshot(page);
  const selectedText = await page.locator('.option-picker__selected-item').first().textContent();

  await pickPack(page, '30개입', 3);
  const afterTwo = await snapshot(page);
  const ariaDisabledAfterLimit = await page
    .locator('.option-picker__card')
    .filter({ hasText: '30개입' })
    .first()
    .getAttribute('aria-disabled');

  await page.locator('.option-picker__remove').first().click();
  await page.waitForTimeout(250);
  const afterRemove = await snapshot(page);

  const noOverlap = await page.evaluate(() => {
    const picker = document.querySelector('#custom-option-picker').getBoundingClientRect();
    const actions = document.querySelector('.detail-purchase__actions').getBoundingClientRect();
    return (
      picker.bottom <= actions.top ||
      picker.top >= actions.bottom ||
      picker.right <= actions.left ||
      picker.left >= actions.right
    );
  });

  await page.close();

  return {
    name,
    width,
    height,
    initial,
    afterOne: { ...afterOne, selectedText },
    afterTwo,
    ariaDisabledAfterLimit,
    afterRemove,
    noOverlap,
    errors,
  };
}

function passed(result) {
  return (
    result.initial.visible &&
    result.initial.cardCount === 4 &&
    result.initial.nativeHidden > 0 &&
    result.afterOne.customSelected === 1 &&
    result.afterOne.nativeRows === 1 &&
    result.afterOne.purchaseCount === '1' &&
    result.afterOne.purchaseTotal === '총 70,500원' &&
    result.afterTwo.customSelected === 2 &&
    result.afterTwo.nativeRows === 2 &&
    result.afterTwo.disabled30 === 1 &&
    result.ariaDisabledAfterLimit === 'true' &&
    result.afterRemove.customSelected === 1 &&
    result.afterRemove.nativeRows === 1 &&
    result.afterRemove.disabled30 === 0 &&
    result.noOverlap &&
    result.errors.length === 0
  );
}

const browser = await chromium.launch({ headless: true });
const results = [
  await runViewport(browser, 'mobile', 390, 844),
  await runViewport(browser, 'desktop', 1440, 1000),
];
await browser.close();

const pass = results.every(passed);
console.log(JSON.stringify({ pass, baseUrl: BASE_URL, results }, null, 2));
process.exit(pass ? 0 : 1);
