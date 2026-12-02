import fs from 'node:fs';
import assert from 'node:assert/strict';
import { connect, sleep } from './browser.mjs';
const saved = JSON.parse(fs.readFileSync('.review/target.json', 'utf8'));
const b = await connect(saved.id);
const text = () => b.evaluate('document.body.innerText');
const wait = (content) =>
  b.waitFor(
    `document.body.innerText.includes(${JSON.stringify(content)})`,
    45000,
  );
const click = async (label) => {
  await b.click(label);
  await sleep(450);
};
const select = async (label, option) => {
  await click(label);
  await click(option);
};
const close = async () => {
  await click('Close');
  await sleep(200);
};
const matrix = async (name) => {
  for (const width of [360, 390, 768, 1024, 1280]) {
    await b.resize(width, width < 600 ? 844 : 960);
    await b.evaluate(
      "document.querySelectorAll('div').forEach(e=>{if(e.scrollHeight>e.clientHeight+30)e.scrollTop=0})",
    );
    await sleep(250);
    await b.screenshot(`.review/${name}-${width}.png`);
    const dimensions = await b.evaluate(
      '({viewport:innerWidth,scroll:document.documentElement.scrollWidth})',
    );
    assert.equal(
      dimensions.scroll,
      dimensions.viewport,
      `${name} at ${width}: horizontal overflow`,
    );
  }
  console.log(`PASS ${name}: 360, 390, 768, 1024, 1280`);
};
try {
  await b.resize(1280, 960);
  await b.send('Page.navigate', { url: 'http://localhost:8082/' });
  await wait('Use demo credentials');
  await matrix('login');
  await click('Login to Dashboard');
  await wait('Email/Username is required.');
  await click('Use demo credentials');
  await b.fill('Password', 'incorrect');
  await click('Login to Dashboard');
  await wait('Invalid demo credentials.');
  await b.fill('Password', 'Cashier123!');
  await click('Login to Dashboard');
  await wait('Choose a branch to continue');
  await matrix('branches');
  await click('Enter Lucena Main');
  await wait('Sales Details');
  await matrix('dashboard');
  await select('Month', 'November');
  await wait('November 2026');
  await select('Year', '2025');
  await wait('November 2025');
  await select('Month', 'December');
  await select('Year', '2026');
  console.log(
    'PASS login validation, explicit branch selection, month/year filters',
  );
  await click('POS');
  await wait('Tap to add to your order');
  await matrix('pos');
  await click('Add Tapsilog');
  await click('Add Tapsilog');
  await click('Add Brewed Coffee');
  await b.resize(390, 844);
  await click('View cart (3)');
  await click('Checkout');
  await wait('Payment is insufficient.');
  await b.screenshot('.review/pos-cart-390.png');
  await click('Discounts & service charge');
  await b.fill('Product discount Tapsilog', '10');
  await b.fill('Service Charge (₱)', '20');
  await b.fill('Other discount (%)', '5');
  await select('Discount Type', 'PWD · 10% (demo)');
  await b.fill('Try AYOS10', 'AYOS10');
  await click('Apply');
  await b.fill('Amount 1 (₱)', '100');
  await click('Add payment');
  await select('Payment method', 'GCash');
  // The first picker is payment 1; keep cash in payment 2 and use a reference in payment 1.
  await b.fill('Reference 1 *', 'GCASH-DEMO-001');
  await click('Use remaining balance');
  await click('Checkout');
  await wait('Sales Receipt');
  await click('Queue Print');
  await b.screenshot('.review/sales-receipt-390.png');
  await close();
  console.log(
    'PASS POS discounts, split payment, insufficient payment, receipt, print queue',
  );
  await b.resize(1280, 960);
  await click('Products + Cart');
  await click('Add Bottled Water');
  await click('Credit');
  await select('Credited employee *', 'Juan Dela Cruz · Front Desk');
  await click('Record Credit');
  await wait('Employee Credit Voucher');
  await close();
  await click('Add Tapsilog');
  await click('Hold Transaction');
  await click('Held Transactions (1)');
  await click('Resume');
  await wait('Transaction resumed'.toLowerCase()).catch(() => {});
  await click('Use remaining balance');
  await click('Checkout');
  await wait('Sales Receipt');
  await close();
  console.log('PASS employee credit and hold/resume');
  await click('Booking Board');
  await wait('All 12 rooms');
  await matrix('booking-board');
  await b.resize(390, 844);
  await click('Room 101, Available');
  await click('Start Check-in');
  await wait('Guest Name is required.');
  await b.fill('Guest Name *', 'Review Guest');
  await b.fill('Guest Count *', '3');
  await b.fill('Promo Code (optional)', 'AYOS10');
  await b.screenshot('.review/checkin-form-390.png');
  await click('Reserve Room');
  await wait('Reservation Confirmation');
  await close();
  await click('Room 101, Reserved');
  await wait('Receipts & printing');
  await click('Start Check-in');
  await wait('Check-in Receipt');
  await close();
  await b.resize(1280, 960);
  await click('Add Order / Charge');
  await click('Add Bottled Water');
  await click('Add Bottled Water');
  await click('Add Order');
  await wait('Room Order Slip');
  await close();
  await click('Cancel item Bottled Water');
  await b.fill('Void Password *', 'DEMO123');
  await b.fill('Notes / Cancellation reason *', 'Guest changed the order');
  await click('Confirm Cancellation');
  await wait('Order Cancellation Receipt');
  await close();
  await click('TRANSFER ROOM');
  await select('Select Available Room *', 'Room 108 · Standard');
  await b.fill('Void Password *', 'DEMO123');
  await b.fill('Notes', 'Guest requested a quieter room');
  await click('Transfer');
  await wait('Room Transfer Receipt');
  await close();
  await click('Edit');
  await b.fill('Guest Name *', 'Review Guest Updated');
  await click('Save Changes');
  await wait('Review Guest Updated');
  await matrix('booking-detail');
  await click('CHECK-OUT');
  await b.fill('Amount tendered (₱)', '1');
  await click('Confirm Check Out');
  await wait('Payment is insufficient.');
  await b.fill('Amount tendered (₱)', '2000');
  await click('Confirm Check Out');
  await wait('Check Out Receipt');
  await close();
  await click('Go Back to Booking Board');
  await wait('All 12 rooms');
  await click('Room 103, Reserved');
  await wait('Receipts & printing');
  await click('Cancel Reservation');
  await b.fill('Void Password *', 'DEMO123');
  await b.fill('Notes / Cancellation reason *', 'Travel cancelled');
  await click('Confirm Cancellation');
  await wait('Reservation Cancellation Receipt');
  await close();
  console.log(
    'PASS check-in validation, reservation, room order, item cancellation, transfer, edit, checkout, reservation cancellation',
  );
  await click('Expenses');
  await wait('Expense Listing');
  await matrix('expenses');
  await click('Add Expense');
  await click('Save Expense');
  await wait('Description is required.');
  await b.fill('Description *', 'Review cleaning supplies');
  await b.fill('Amount (₱) *', '125.50');
  await click('Save Expense');
  await wait('Expense Voucher');
  await close();
  await b.fill('Search expenses', 'Review cleaning supplies');
  await click('Details');
  await click('Edit Expense');
  await b.fill('Amount (₱) *', '175.50');
  await click('Save Expense');
  await wait('Expense Voucher');
  await close();
  await click('Details');
  await click('Void expense');
  await b.fill('Reason *', 'Duplicate demo voucher');
  await click('Confirm Void');
  await wait('Voided');
  console.log('PASS create/edit/void expense and voucher preview');
  await click('Print Queue');
  await wait('waiting to print');
  await click('Simulate print all');
  await wait('Printed');
  await click('Order Slips');
  await wait('Kitchen and counter orders');
  await click('POS');
  await click('Products + Cart');
  await click('Add Tapsilog');
  await click('Change active branch');
  await wait('The active cart and unsaved form');
  await click('Keep working');
  await click('Change active branch');
  await click('Switch branch');
  await wait('Choose a branch to continue');
  await click('Enter Tayabas Branch');
  await wait('See how Tayabas Branch');
  await click('Booking Board');
  await wait('Room Board');
  assert.ok((await text()).includes('201'));
  assert.ok(!(await text()).includes('Review Guest Updated'));
  await click('Reset demo data');
  await click('Reset demo');
  await wait('Cashier Dashboard');
  await click('Logout');
  await click('Logout');
  await wait('Login to Dashboard');
  console.log(
    'PASS queue, order slips, cart discard confirmation, branch isolation, reset, logout',
  );
  const exceptions = b.events.filter(
    (e) => e.method === 'Runtime.exceptionThrown',
  );
  assert.equal(exceptions.length, 0, JSON.stringify(exceptions));
  const apiRequests = b.events.filter(
    (e) =>
      e.method === 'Network.requestWillBeSent' &&
      /\/api\/users|127\.0\.0\.1\/api/.test(e.params.request.url),
  );
  assert.equal(apiRequests.length, 0);
  fs.writeFileSync(
    '.review/journey-results.json',
    JSON.stringify(
      {
        passed: true,
        widths: [360, 390, 768, 1024, 1280],
        apiRequests: 0,
        exceptions: 0,
      },
      null,
      2,
    ),
  );
  console.log('ALL UI REVIEW CHECKS PASSED');
} catch (error) {
  await b.screenshot('.review/journey-error.png');
  console.log((await text()).slice(-5500));
  console.log(
    JSON.stringify(
      b.events
        .filter((e) => e.method === 'Runtime.exceptionThrown')
        .map((e) => e.params.exceptionDetails?.exception?.description),
    ).slice(0, 2000),
  );
  throw error;
} finally {
  b.close();
}
