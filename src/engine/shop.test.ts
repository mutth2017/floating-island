import { it, expect } from 'vitest'
import { checkPurchase } from './shop'

const bench = { price: 40, repeatable: false, alreadyOwned: false, walletBalance: 40 }

it('buys with exactly enough coins', () => {
  expect(checkPurchase(bench)).toEqual({ canBuy: true, alreadyOwned: false, coinsMissing: 0 })
})
it('says how many coins are missing', () => {
  expect(checkPurchase({ ...bench, walletBalance: 5 })).toMatchObject({ canBuy: false, coinsMissing: 35 })
})
it('a decoration is bought once, a treat any number of times', () => {
  expect(checkPurchase({ ...bench, alreadyOwned: true })).toMatchObject({ canBuy: false, alreadyOwned: true })
  expect(checkPurchase({ ...bench, repeatable: true, alreadyOwned: true }).canBuy).toBe(true)
})
