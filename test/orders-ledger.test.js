'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var orders = require('../lib/orders');
var dates = require('../lib/dates');
var ledger = require('../lib/ledger');

function makeMeeraDb() {
  return {
    customers: [{
      id: 1,
      name: 'Meera Joshi',
      openingBalance: 450,
      totalBilled: 1982.01,
      totalSettled: 1200,
      balance: 1232.01
    }],
    nextSettlementId: 505,
    settlements: []
  };
}

function makeOrdersDb() {
  return {
    orders: [
      { id: 1001, date: '28/12/2021', customer: 'Meera Joshi' },
      { id: 1004, date: '30/01/2022', customer: 'Kalyani Foods' },
      { id: 1008, date: '15/03/2022', customer: 'Walk-in' }
    ]
  };
}

test('CURRENT BEHAVIOUR: orders.list sorts mixed DD/MM/YYYY dates newest first', function () {
  var result = orders.list(makeOrdersDb(), {});
  assert.deepEqual(result.map(function (order) { return order.id; }), [1008, 1004, 1001]);
});

test('CURRENT BEHAVIOUR: orders.list applies YYYY-MM-DD date-picker bounds inclusively', function () {
  var result = orders.list(makeOrdersDb(), { from: '2022-01-01', to: '2022-03-15' });
  assert.deepEqual(result.map(function (order) { return order.id; }), [1008, 1004]);
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey accepts DD/MM/YYYY and ISO dates', function () {
  assert.equal(dates.normalizeDateKey('15/03/2022'), '2022-03-15');
  assert.equal(dates.normalizeDateKey('30/01/2022'), '2022-01-30');
  assert.equal(dates.normalizeDateKey('28/12/2021'), '2021-12-28');
  assert.equal(dates.normalizeDateKey('2022-03-15'), '2022-03-15');
});

test('CURRENT BEHAVIOUR: dates.normalizeDateKey returns empty string for invalid dates', function () {
  assert.equal(dates.normalizeDateKey('31/02/2022'), '');
  assert.equal(dates.normalizeDateKey('not-a-date'), '');
  assert.equal(dates.normalizeDateKey(''), '');
});

test('CURRENT BEHAVIOUR: recordSettlement applies numeric 500 and recalculates Meera balance', function () {
  var db = makeMeeraDb();
  var result = ledger.recordSettlement(db, 1, 500, 'upi', 'test payment');

  assert.equal(result.ok, true);
  assert.equal(result.settlement.amount, 500);
  assert.equal(typeof result.settlement.amount, 'number');
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(db.settlements.length, 1);
});

test('CURRENT BEHAVIOUR: recordSettlement coerces JSON string "500" and recalculates Meera balance', function () {
  var db = makeMeeraDb();
  var result = ledger.recordSettlement(db, 1, '500', 'upi', 'JSON string payment');

  assert.equal(result.ok, true);
  assert.equal(result.settlement.amount, 500);
  assert.equal(typeof result.settlement.amount, 'number');
  assert.equal(result.customer.totalSettled, 1700);
  assert.equal(result.customer.balance, 732.01);
  assert.equal(db.settlements.length, 1);
});

test('CURRENT BEHAVIOUR: recordSettlement rejects zero, negative, and non-numeric amounts without mutation', function () {
  [0, -500, 'not-a-number'].forEach(function (amount) {
    var db = makeMeeraDb();
    var result = ledger.recordSettlement(db, 1, amount, 'upi', 'invalid payment');

    assert.equal(result.ok, false);
    assert.match(result.error, /greater than zero/);
    assert.equal(db.customers[0].totalSettled, 1200);
    assert.equal(db.customers[0].balance, 1232.01);
    assert.equal(db.settlements.length, 0);
    assert.equal(db.nextSettlementId, 505);
  });
});

test('correct behavior: date range is chronological and a JSON string settlement yields ₹732.01', function () {
  var result = orders.list(makeOrdersDb(), { from: '2022-01-01', to: '2022-03-15' });
  assert.deepEqual(result.map(function (order) { return order.id; }), [1008, 1004]);

  var db = makeMeeraDb();
  var settlement = ledger.recordSettlement(db, 1, '500', 'upi', 'JSON settlement');
  assert.equal(settlement.ok, true);
  assert.equal(settlement.settlement.amount, 500);
  assert.equal(typeof settlement.settlement.amount, 'number');
  assert.equal(settlement.customer.balance, 732.01);
});
