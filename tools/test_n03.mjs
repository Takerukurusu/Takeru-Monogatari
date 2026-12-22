import test from 'node:test';import assert from 'node:assert';
import {inventoryValue,lowStock,cartTotal} from './n03.mjs';
test('inv',()=>assert.equal(inventoryValue([{qty:2,price:100}]),200));
test('low',()=>assert.equal(lowStock([{qty:0},{qty:5}]).length,1));
test('cart',()=>assert.equal(cartTotal([{qty:3,price:50}]),150));
