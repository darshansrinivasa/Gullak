import assert from 'node:assert/strict'
import test from 'node:test'
import { formatCurrencyShort } from '../src/utils/format.js'

test('short currency shows paise only when there are some', () => {
  assert.equal(formatCurrencyShort(1200), '₹1,200')
  assert.equal(formatCurrencyShort(1200.5), '₹1,200.50')
  assert.equal(formatCurrencyShort(0.1 + 0.2), '₹0.30')
})
