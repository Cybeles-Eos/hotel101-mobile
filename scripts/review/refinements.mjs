import fs from 'node:fs';
import assert from 'node:assert/strict';
import { connect, sleep } from './browser.mjs';
const b = await connect(
  JSON.parse(fs.readFileSync('.review/target.json', 'utf8')).id,
);
const wait = (value) =>
  b.waitFor(
    `document.body.innerText.includes(${JSON.stringify(value)})`,
    45000,
  );
const click = async (label) => {
  await b.click(label);
  await sleep(450);
};
try {
  await b.resize(1280, 960);
  await b.send('Page.navigate', { url: 'http://localhost:8082/' });
  await wait('Use demo credentials');
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      await click('Use demo credentials');
    } catch {}
    if (
      await b.evaluate(
        `document.querySelector('input[aria-label="Email/Username"]')?.value === 'cashier@ayos.demo'`,
      )
    )
      break;
    await sleep(500);
  }
  await click('Login to Dashboard');
  await wait('Choose a branch to continue');
  await click('Enter Lucena Main');
  await wait('Sales Details');
  await b.resize(768, 960);
  await click('Navigate to POS');
  await wait('Tap to add to your order');
  await wait('Products + Cart');
  await wait('Your cart is empty');
  assert.equal(await b.evaluate(`Math.abs(document.querySelector('[aria-label="Add Tapsilog"]').getBoundingClientRect().top - document.querySelector('[aria-label="Add Longsilog"]').getBoundingClientRect().top) < 2`), true, 'Tablet product cards should share a row');
  await b.screenshot('.review/pos-768.png');
  await click('Discounts & service charge');
  await b.fill('Service Charge (₱)', '20');
  await click('Change active branch');
  await wait('The active cart and unsaved form');
  await click('Keep working');
  await b.fill('Service Charge (₱)', '0');
  await click('Add Tapsilog');
  await b.resize(390, 844);
  await click('View cart (1)');
  await click('Use remaining balance');
  await click('Checkout');
  await wait('Sales Receipt');
  await click('Queue Print');
  await wait('Added to the demo Print Queue.');
  await click('Print Now');
  await wait('Print simulation complete. No printer was contacted.');
  await b.screenshot('.review/receipt-feedback-390.png');
  await click('Close');
  await click('Navigate to Booking Board');
  await wait('All 12 rooms');
  await click('Room 102, Occupied');
  await wait('Receipts & printing');
  await click('Edit');
  await b.fill('Guest Name *', 'Unsaved name');
  await click('Change active branch');
  await wait('The active cart and unsaved form');
  await click('Keep working');
  await click('Discard changes');
  await click('Discard changes');
  await wait('Miguel Ramos');
  await click('Add Order / Charge');
  await click('Custom charge');
  await b.fill('Item Name *', 'Laundry charge');
  await b.fill('Price (₱) *', '120');
  await b.fill('Quantity *', '2');
  await click('Add charge to order');
  await click('Add Order & Queue Print');
  await wait('Room Order Slip');
  await wait('Added to the demo Print Queue.');
  await click('Close');
  await click('Cancel order slip');
  await b.fill('Void Password *', 'incorrect');
  await b.fill('Notes / Cancellation reason *', 'Review cancellation');
  await click('Confirm Cancellation');
  await wait('Use demo Void Password: DEMO123');
  await b.fill('Void Password *', 'DEMO123');
  await click('Confirm Cancellation');
  await wait('Order Cancellation Receipt');
  await click('Close');
  await click('Navigate to Expenses');
  await wait('Expense Listing');
  await click('Add Expense');
  await b.fill('Description *', 'Unsaved expense');
  await click('Close');
  await wait('Discard expense changes?');
  await click('Keep working');
  assert.equal(
    await b.evaluate(
      'document.querySelector(\'textarea[aria-label="Description *"]\').value',
    ),
    'Unsaved expense',
  );
  await click('Close');
  await click('Discard');
  await click('Open navigation');
  await wait('Cashier navigation');
  await click('Print Queue');
  await wait('waiting to print');
  await b.screenshot('.review/print-queue-390.png');
  await b.resize(1280, 960);
  await click('Logout');
  await click('Logout');
  await wait('Login to Dashboard');
  assert.equal(
    b.events.filter((e) => e.method === 'Runtime.exceptionThrown').length,
    0,
  );
  console.log(
    'PASS tablet split view, cart-only form discard guard, print feedback, rotation, booking edit discard, custom charges, queue, whole-slip cancellation, invalid approval, unsaved expense confirmation, phone drawer, logout',
  );
} catch (error) {
  await b.screenshot('.review/refinements-error.png');
  console.log((await b.evaluate('document.body.innerText')).slice(-4500));
  throw error;
} finally {
  b.close();
}
