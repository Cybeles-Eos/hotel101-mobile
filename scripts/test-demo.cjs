const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { test } = require('node:test');
const ts = require('typescript');
const output = path.resolve(__dirname, '../.review/domain');
fs.mkdirSync(output, { recursive: true });
for (const file of ['model', 'fixtures', 'mutations']) {
  const source = fs.readFileSync(
    path.resolve(__dirname, `../src/demo/${file}.ts`),
    'utf8',
  );
  fs.writeFileSync(
    path.join(output, `${file}.js`),
    ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2022,
      },
    }).outputText,
  );
}
const m = require(path.join(output, 'model.js'));
const { createDemoData } = require(path.join(output, 'fixtures.js'));
const actions = require(path.join(output, 'mutations.js'));

test('each branch has all room statuses, products, and a reconciled booking history', () => {
  const data = createDemoData();
  for (const branch of data.branches) {
    assert.ok(
      data.products.filter((p) => p.branchId === branch.id).length >= 12,
    );
    assert.equal(
      new Set(
        data.rooms.filter((r) => r.branchId === branch.id).map((r) => r.status),
      ).size,
      7,
    );
    assert.deepEqual(
      new Set(
        data.bookings
          .filter((b) => b.branchId === branch.id)
          .map((b) => b.status),
      ),
      new Set(['Active', 'Reserved', 'Completed', 'Cancelled']),
    );
  }
  for (const booking of data.bookings.filter((b) => b.status === 'Completed')) {
    const transaction = data.transactions.find(
      (t) => t.id === `ROOM-${booking.id}`,
    );
    assert.equal(
      transaction.total,
      m.bookingTotals(
        booking,
        data.rooms.find((r) => r.id === booking.roomId),
      ).total,
    );
    assert.equal(booking.paid, transaction.total);
  }
});
test('POS applies sequential discounts, split payment, service charge, and change to the cent', () => {
  const data = createDemoData();
  const cart = {
    ...m.emptyCart(),
    lines: [
      { productId: 'lucena-p1', quantity: 2, discount: 10 },
      { productId: 'lucena-p7', quantity: 3, discount: 0 },
    ],
    discountType: 'Senior Citizen',
    otherType: 'Percent',
    otherDiscount: '5',
    promo: 'AYOS10',
    serviceCharge: '20',
    payments: [
      { id: 'a', method: 'Cash', amount: '200', reference: '' },
      { id: 'b', method: 'GCash', amount: '300', reference: 'DEMO' },
    ],
  };
  assert.deepEqual(m.calculateCart(cart, data.products), {
    subtotal: 420,
    productDiscount: 33,
    typeDiscount: 38.7,
    otherDiscount: 17.42,
    promoDiscount: 33.09,
    serviceCharge: 20,
    total: 317.79,
    paid: 500,
    change: 182.21,
    outstanding: 0,
  });
  cart.otherType = 'Fixed Amount';
  cart.otherDiscount = '9999';
  assert.equal(m.calculateCart(cart, data.products).total, 20);
});
test('visible line totals reconcile with subtotal after per-line currency rounding', () => {
  const data = createDemoData();
  const cart = {
    ...m.emptyCart(),
    lines: [
      { productId: 'lucena-p1', quantity: 1, discount: 0.3 },
      { productId: 'lucena-p5', quantity: 3, discount: 0.3 },
    ],
  };
  const lineSum = m.round(
    cart.lines.reduce(
      (s, l) =>
        s +
        m.cartLineTotals(
          l,
          data.products.find((p) => p.id === l.productId),
        ).total,
      0,
    ),
  );
  assert.equal(m.calculateCart(cart, data.products).total, lineSum);
});
test('check-in, extra guests, room order, cancellation, transfer and checkout reconcile stock and revenue', () => {
  let data = createDemoData();
  const room = data.rooms.find(
    (r) => r.branchId === 'lucena' && r.status === 'Available',
  );
  const result = actions.createBooking(
    data,
    room.id,
    { ...m.newBookingDraft(), guest: 'Review Guest', guests: '3' },
    false,
  );
  data = result.data;
  assert.equal(data.rooms.find((r) => r.id === room.id).status, 'Occupied');
  assert.equal(m.bookingTotals(result.booking, room).extraGuest, 150);
  const product = data.products.find((p) => p.id === 'lucena-p1');
  const stock = product.stock;
  const added = actions.appendOrder(
    data,
    result.booking.id,
    [
      {
        id: 'review-item',
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: 2,
        station: product.station,
        cancelled: false,
      },
    ],
    'Room delivery',
  );
  data = added.data;
  assert.equal(data.products.find((p) => p.id === product.id).stock, stock - 2);
  const slipId = data.bookings.find((b) => b.id === result.booking.id).orders[0]
    .id;
  data = actions.cancelOrder(
    data,
    result.booking.id,
    slipId,
    'review-item',
    'Wrong item',
  );
  data = actions.cancelOrder(
    data,
    result.booking.id,
    slipId,
    'review-item',
    'Repeat submission',
  );
  assert.equal(data.products.find((p) => p.id === product.id).stock, stock);
  const target = data.rooms.find(
    (r) => r.branchId === 'lucena' && r.status === 'Available',
  );
  data = actions.transferBooking(
    data,
    result.booking.id,
    target.id,
    'Demo approval',
  ).data;
  assert.equal(data.rooms.find((r) => r.id === room.id).status, 'Housekeeping');
  assert.equal(data.rooms.find((r) => r.id === target.id).status, 'Occupied');
  const beforeRevenue = data.transactions
    .filter((t) => t.kind === 'Booking')
    .reduce((s, t) => s + t.total, 0);
  const total = m.bookingTotals(
    data.bookings.find((b) => b.id === result.booking.id),
    target,
  ).total;
  data = actions.checkoutBooking(data, result.booking.id, 'Cash', '').data;
  assert.equal(
    data.rooms.find((r) => r.id === target.id).status,
    'Housekeeping',
  );
  assert.equal(
    data.bookings.find((b) => b.id === result.booking.id).paid,
    total,
  );
  assert.equal(
    data.transactions
      .filter((t) => t.kind === 'Booking')
      .reduce((s, t) => s + t.total, 0) - beforeRevenue,
    total,
  );
  assert.equal(
    data.branches.find((b) => b.id === 'tayabas').name,
    'Tayabas Branch',
  );
});
test('reservation cancellation releases the room without deleting its history or room record', () => {
  const data = createDemoData();
  const booking = data.bookings.find((b) => b.status === 'Reserved');
  const result = actions.cancelBooking(data, booking.id, 'Guest changed plans');
  assert.equal(result.data.rooms.length, data.rooms.length);
  assert.equal(result.data.bookings.length, data.bookings.length);
  assert.equal(
    result.data.rooms.find((r) => r.id === booking.roomId).status,
    'Available',
  );
  assert.equal(
    result.data.bookings.find((b) => b.id === booking.id).status,
    'Cancelled',
  );
});
test('active cancellation restores order stock and preserves the cancelled slips', () => {
  const data = createDemoData();
  const booking = data.bookings.find((b) => b.orders.length);
  const product = data.products.find(
    (p) => p.id === booking.orders[0].items[0].productId,
  );
  const result = actions.cancelBooking(data, booking.id, 'Demo cancellation');
  assert.equal(
    result.data.products.find((p) => p.id === product.id).stock,
    product.stock + 2,
  );
  assert.ok(
    result.data.bookings
      .find((b) => b.id === booking.id)
      .orders[0].items.every((i) => i.cancelled),
  );
  assert.equal(
    result.data.rooms.find((r) => r.id === booking.roomId).status,
    'Housekeeping',
  );
});
test('dates reject impossible calendar days and reset creates isolated fresh data', () => {
  assert.equal(m.isDate('2026-02-30'), false);
  assert.equal(m.isDate('2026-12-18'), true);
  const first = createDemoData();
  const second = createDemoData();
  first.products[0].stock = 0;
  assert.notEqual(second.products[0].stock, 0);
});
