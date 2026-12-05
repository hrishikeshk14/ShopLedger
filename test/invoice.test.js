'use strict';

var test = require('node:test');
var assert = require('node:assert/strict');
var fs = require('node:fs');
var path = require('node:path');
var config = require('../config');
var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

var samples = [
  {
    name: '#1001, 5% and 18% HSN items, no coupon',
    coupon: '',
    items: [
      { id: 8, sku: 'BEV-001', name: 'Assam CTC Masala Chai 250g', hsn: '0902', price: 140, qty: 2 },
      { id: 2, sku: 'GRN-002', name: 'Unpolished Toor Dal 1kg', hsn: '0713', price: 165, qty: 2 }
    ],
    expected: { subtotal: 610, discount: 0, tax: 66.9, total: 676.9, rates: [18, 5] }
  },
  {
    name: '#1002, SAVE10',
    coupon: 'SAVE10',
    items: [
      { id: 1, sku: 'GRN-001', name: 'Indrayani Basmati Rice 5kg', hsn: '1006', price: 640, qty: 1 },
      { id: 4, sku: 'OIL-001', name: 'Cold-Pressed Sunflower Oil 1L', hsn: '1512', price: 190, qty: 2 }
    ],
    expected: { subtotal: 1020, discount: 102, tax: 45.9, total: 963.9, rates: [5, 5] }
  },
  {
    name: '#1004, SAVE10 capped at ₹150',
    coupon: 'SAVE10',
    items: [
      { id: 5, sku: 'OIL-002', name: 'Cold-Pressed Groundnut Oil 5L', hsn: '1508', price: 1120, qty: 2 }
    ],
    expected: { subtotal: 2240, discount: 150, tax: 104.5, total: 2194.5, rates: [5] }
  },
  {
    name: '#1008, all 18% HSN items, no coupon',
    coupon: '',
    items: [
      { id: 8, sku: 'BEV-001', name: 'Assam CTC Masala Chai 250g', hsn: '0902', price: 140, qty: 1 },
      { id: 12, sku: 'BEV-003', name: 'Kokum Sherbet Concentrate 750ml', hsn: '2106', price: 180, qty: 2 }
    ],
    expected: { subtotal: 500, discount: 0, tax: 90, total: 590, rates: [18, 18] }
  }
];

samples.forEach(function (sample) {
  test('CURRENT BEHAVIOUR: invoice figures for ' + sample.name, function () {
    var totals = pricing.computeTotals(sample.items, sample.coupon);
    var order = {
      id: Number(sample.name.match(/#(\d+)/)[1]),
      items: sample.items,
      coupon: sample.coupon,
      subtotal: totals.subtotal,
      discount: totals.discount,
      tax: totals.tax,
      total: totals.total
    };
    var figures = invoice.computeInvoiceFigures(order);

    assert.deepEqual({
      subtotal: figures.subtotal,
      discount: figures.discount,
      tax: figures.tax,
      total: figures.total,
      rates: figures.rows.map(function (row) { return row.gstPercent; }),
      lineTaxes: figures.rows.map(function (row) { return row.lineTax; })
    }, {
      subtotal: sample.expected.subtotal,
      discount: sample.expected.discount,
      tax: sample.expected.tax,
      total: sample.expected.total,
      rates: sample.expected.rates,
      lineTaxes: totals.lines.map(function (line) { return line.tax; })
    });
    assert.equal(figures.cgst + figures.sgst, totals.tax);
  });
});

test('checkout snapshots the effective GST rate used by later invoice rendering', function () {
  var routeSource = fs.readFileSync(path.join(__dirname, '..', 'routes', 'orders.js'), 'utf8');
  assert.match(routeSource, /gstRate:\s*tax\.getRateForItem\(p\)/);

  var oldRate = config.tax.hsnSlabs['1006'];
  try {
    var item = {
      id: 1,
      name: 'Indrayani Basmati Rice 5kg',
      hsn: '1006',
      price: 640,
      qty: 1,
      gstRate: oldRate / 100
    };
    var totals = pricing.computeTotals([item], 'SAVE10');
    config.tax.hsnSlabs['1006'] = 12;
    var figures = invoice.computeInvoiceFigures({
      items: [item],
      coupon: 'SAVE10',
      subtotal: totals.subtotal,
      discount: totals.discount,
      tax: totals.tax,
      total: totals.total
    });

    assert.deepEqual({
      gstPercent: figures.rows[0].gstPercent,
      lineTax: figures.rows[0].lineTax,
      tax: figures.tax,
      total: figures.total
    }, { gstPercent: 5, lineTax: 28.8, tax: 28.8, total: 604.8 });
  } finally {
    config.tax.hsnSlabs['1006'] = oldRate;
  }
});
