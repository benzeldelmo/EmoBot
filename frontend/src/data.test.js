import { test } from 'node:test';
import assert from 'node:assert/strict';
import { answerFor, isGenericAnswer, classifyReply } from './data.js';

test('generic fallback answer is recognised', () => {
  assert.equal(isGenericAnswer(answerFor('xyz')), true);
  assert.equal(isGenericAnswer(answerFor('waiting')), false);
});

const base = { ok: false, status: null, threw: false, usedGemini: false, ruleText: answerFor('waiting') };

test('Gemini answered', () => assert.equal(classifyReply({ ...base, usedGemini: true, ok: true, status: 200 }), 'gemini'));
test('rate limited', () => assert.equal(classifyReply({ ...base, usedGemini: true, status: 429 }), 'rate-limited'));
test('network error', () => assert.equal(classifyReply({ ...base, usedGemini: true, threw: true }), 'failed'));
test('Gemini server error', () => assert.equal(classifyReply({ ...base, usedGemini: true, status: 502 }), 'failed'));
test('Gemini off, specific rule answer', () => assert.equal(classifyReply(base), 'rule'));
test('Gemini off, question not understood', () => assert.equal(classifyReply({ ...base, ruleText: answerFor('xyz') }), 'unclear'));
