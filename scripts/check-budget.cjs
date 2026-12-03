'use strict';
const assert = require('node:assert/strict');
const program = require('../program.js');
const rules = Array.from({length: 12}, () => ({c: 'visible', m: 'approach', s: 'fire'}));
const overBudget = [...rules, {c: 'always', m: 'hold', s: 'wait'}];
for (const convert of [rules => rules, program.asFlow]) {
  const maximum = convert(rules);
  const over = convert(overBudget);
  assert.equal(program.cost(maximum), 36);
  assert.equal(program.valid(maximum), true);
  assert.equal(program.cost(over), 37);
  assert.equal(program.valid(over), false);
}
for (const preset of Object.values(program.presets)) assert.ok(program.valid(preset));
console.log('Priority rules and flow graphs accept 36 chips and reject 37.');
