'use strict';

var assert = require('node:assert/strict');
var test = require('node:test');

var invoice = require('../lib/invoice');
var pricing = require('../lib/pricing');

function assertInvoiceMatchesCheckout(order) {
  var checkout = pricing.computeTotals(order.items, order.coupon);
  var figures = invoice.computeInvoiceFigures(order);

  ['subtotal', 'discount', 'tax', 'cgst', 'sgst', 'total'].forEach(function (key) {
    assert.equal(figures[key], checkout[key], key + ' should match checkout');
  });

  assert.deepEqual(figures.rows.map(function (row) {
    return {
      gstPercent: row.gstPercent,
      line: row.line,
      lineTax: row.lineTax
    };
  }), checkout.lines.map(function (line) {
    return {
      gstPercent: line.gstPercent,
      line: line.gross,
      lineTax: line.tax
    };
  }));
}

var mixedSlabItems = [
  { id: 1, name: 'Rice', sku: 'RICE', hsn: '1006', price: 100, qty: 3 },
  { id: 2, name: 'Tea', sku: 'TEA', hsn: '0902', price: 100, qty: 3 }
];

test('invoice uses checkout HSN slab calculations', function () {
  var figures = invoice.computeInvoiceFigures({ items: mixedSlabItems, coupon: '' });

  assert.equal(figures.tax, 69);
  assert.equal(figures.total, 669);
  assert.deepEqual(figures.rows.map(function (row) { return row.gstPercent; }), [5, 18]);
  assertInvoiceMatchesCheckout({ items: mixedSlabItems, coupon: '' });
});

test('invoice matches checkout after a flat coupon is apportioned before GST', function () {
  var order = { items: mixedSlabItems, coupon: 'FLAT50' };
  var figures = invoice.computeInvoiceFigures(order);

  assert.equal(figures.discount, 50);
  assert.equal(figures.tax, 63.25);
  assert.equal(figures.total, 613.25);
  assertInvoiceMatchesCheckout(order);

  order.total = figures.total;
  var html = invoice.render(order);
  assert.match(html, /Invoice Total<\/td><td class="r">₹613\.25/);
  assert.doesNotMatch(html, /Accountant Reconciliation Notice/);
});
