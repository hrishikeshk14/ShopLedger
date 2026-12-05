'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var inventory = require('../lib/inventory');
var orders = require('../lib/orders');

function productWithOneSellableUnit() {
  return { id: 7, sku: 'TEST-007', name: 'Test Product', hsn: '1006', price: 10, stock: 4, reserved: 3 };
}

function orderLine(qty) {
  return {
    id: 7,
    sku: 'TEST-007',
    name: 'Test Product',
    hsn: '1006',
    gstRate: 0.05,
    price: 10,
    qty: qty
  };
}

test('CURRENT BEHAVIOUR: inventory.check accepts exactly one sellable unit', function () {
  var product = productWithOneSellableUnit();
  assert.equal(inventory.getSellableStock(product), 1);
  assert.deepEqual(inventory.check([product], [orderLine(1)]), { ok: true });
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantity two when only one is sellable', function () {
  var product = productWithOneSellableUnit();
  var result = inventory.check([product], [orderLine(2)]);
  assert.equal(result.ok, false);
  assert.match(result.msg, /1 sellable available/);
});

test('CURRENT BEHAVIOUR: inventory.check rejects quantity zero', function () {
  var product = productWithOneSellableUnit();
  var result = inventory.check([product], [orderLine(0)]);
  assert.equal(result.ok, false);
  assert.match(result.msg, /Invalid quantity/);
});

test('CURRENT BEHAVIOUR: stock 4 with reserved 3 exposes one sellable unit', function () {
  var product = productWithOneSellableUnit();
  assert.equal(inventory.getSellableStock(product), 1);
  assert.equal(inventory.check([product], [orderLine(1)]).ok, true);
});

test('CURRENT BEHAVIOUR: reserving then cancelling a pending order restores stock once', function () {
  var product = productWithOneSellableUnit();
  var line = orderLine(1);
  var db = {
    products: [product],
    orders: [{ id: 77, status: 'pending', paymentMode: 'cash', items: [line] }]
  };
  var before = { stock: product.stock, reserved: product.reserved };

  inventory.reserve(db.products, [line]);
  var afterReserve = { stock: product.stock, reserved: product.reserved };
  var cancelled = orders.cancel(db, 77, 'test cancellation');
  var afterCancel = { stock: product.stock, reserved: product.reserved };
  var cancelledAgain = orders.cancel(db, 77, 'duplicate cancellation');

  assert.deepEqual(before, { stock: 4, reserved: 3 });
  assert.deepEqual(afterReserve, { stock: 3, reserved: 3 });
  assert.equal(cancelled.ok, true);
  assert.equal(cancelled.order.status, 'cancelled');
  assert.deepEqual(afterCancel, { stock: 4, reserved: 3 });
  assert.equal(cancelledAgain.ok, false);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, afterCancel);
});

test('correct behavior: last sellable unit can be bought and cancellation restores it exactly once', function () {
  var product = productWithOneSellableUnit();
  var line = orderLine(1);
  var db = {
    products: [product],
    orders: [{ id: 78, status: 'pending', paymentMode: 'cash', items: [line] }]
  };

  assert.equal(inventory.check(db.products, [line]).ok, true);
  assert.equal(inventory.check(db.products, [orderLine(2)]).ok, false);
  inventory.reserve(db.products, [line]);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 3, reserved: 3 });

  assert.equal(orders.cancel(db, 78, 'acceptance test').ok, true);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 4, reserved: 3 });
  assert.equal(orders.cancel(db, 78, 'repeat').ok, false);
  assert.deepEqual({ stock: product.stock, reserved: product.reserved }, { stock: 4, reserved: 3 });
});
