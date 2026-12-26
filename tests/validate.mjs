import fs from 'node:fs';
import assert from 'node:assert/strict';

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const skill = fs.readFileSync(new URL('../SKILL.md', import.meta.url), 'utf8');

// 1. Validate SKILL.md non-empty & has key monetization sections
assert.ok(skill.length > 1000, 'SKILL.md should be comprehensive');
assert.match(skill, /x402/i, 'SKILL.md must cover x402');
assert.match(skill, /compute-wager/i, 'SKILL.md must cover compute-wager');

// 2. Validate index.html structure & embedded JS syntax
assert.match(html, /<!DOCTYPE html>/i);
assert.match(html, /calcApi\(\)/);
assert.match(html, /calcMedia\(\)/);
const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
assert.ok(scriptMatch, 'index.html must contain inline script');
// Parse-check embedded JS
new Function(scriptMatch[1]);

console.log('ALL TESTS PASSED: SKILL.md (' + skill.length + ' bytes) + index.html (' + html.length + ' bytes) + inline JS syntax verified.');
