import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeChatPayload, compatibleChatPayload } from '../src/normalize.js';
function freeze(value) { if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); } return value; }
const valid = () => ({ model: 'test-model', messages: [{ role: 'user', content: 'Hello' }] });

test('valid payload is identity-preserved, including surrounding whitespace in real text', () => {
  const payload = freeze({ messages: [{ role: 'user', content: '  hello\n' }] });
  assert.equal(compatibleChatPayload(payload), payload);
});
for (const index of [0, 1, 344, 502, 1000]) {
  for (const blank of ['', ' \r\n\t', [], [{ type: 'text', text: '' }], [{ type: 'text', text: '\n' }], null]) {
    test(`historical/future empty user at ${index}, ${JSON.stringify(blank)}`, () => {
      const messages = Array.from({ length: index }, () => ({ role: 'user', content: 'x' }));
      messages.push({ role: 'user', content: blank }, { role: 'user', content: 'Continue' });
      const payload = freeze({ model: 'test-model', messages, stream: true });
      const before = JSON.stringify(payload);
      const { payload: out, stats } = normalizeChatPayload(payload);
      assert.equal(out.messages.length, index + 1);
      assert.equal(out.messages.at(-1).content, 'Continue');
      assert.equal(stats.droppedByRole.user, 1);
      assert.equal(JSON.stringify(payload), before);
      assert.equal(compatibleChatPayload(out), out);
    });
  }
}
test('tool-only assistant and empty result keep exact order and association', () => {
  const payload = freeze({ messages: [
    { role: 'user', content: 'Check' },
    { role: 'assistant', content: '', reasoning_content: 'private thinking', tool_calls: [{ id: 'call_1', type: 'function', function: { name: 'status', arguments: '{}' } }] },
    { role: 'tool', tool_call_id: 'call_1', name: 'status', content: '\r\n', is_error: true },
  ] });
  const out = compatibleChatPayload(payload);
  assert.equal(out.messages.length, 3);
  assert.equal(out.messages[1].tool_calls, payload.messages[1].tool_calls);
  assert.equal(out.messages[1].reasoning_content, 'private thinking');
  assert.equal(out.messages[1].content, null);
  assert.equal(out.messages[2].tool_call_id, 'call_1');
  assert.equal(out.messages[2].content, '(no tool output)');
  assert.equal(out.messages[2].is_error, true);
});
test('parallel tool call ids are never fabricated, lost or reordered', () => {
  const payload = freeze({ messages: [
    { role: 'assistant', content: null, tool_calls: [{ id: 'b' }, { id: 'a' }] },
    { role: 'tool', tool_call_id: 'b', content: [] },
    { role: 'tool', tool_call_id: 'a', content: 'OK' },
  ] });
  const out = compatibleChatPayload(payload);
  assert.deepEqual(out.messages[0].tool_calls.map(x => x.id), ['b', 'a']);
  assert.deepEqual(out.messages.slice(1).map(x => x.tool_call_id), ['b', 'a']);
});
test('image, audio, file and unknown blocks survive while blank text parts are removed', () => {
  for (const part of [{ type: 'image_url', image_url: { url: 'data:image/png;base64,AA==' } }, { type: 'input_audio', input_audio: { data: 'AA==' } }, { type: 'file', file: { file_id: 'f' } }, { type: 'future_extension', value: 1 }]) {
    const payload = freeze({ messages: [{ role: 'user', content: [{ type: 'text', text: ' ' }, part] }] });
    const out = compatibleChatPayload(payload);
    assert.deepEqual(out.messages[0].content, [part]);
    assert.equal(out.messages[0].content[0], part);
  }
});
test('only blank ordinary instructions and content-free assistants are skipped', () => {
  const payload = freeze({ messages: [{ role: 'system', content: '\n' }, { role: 'developer', content: [] }, { role: 'assistant', content: null, reasoning_content: 'not moved to visible text' }, { role: 'user', content: 'Real task' }] });
  assert.deepEqual(compatibleChatPayload(payload).messages, [payload.messages[3]]);
});
test('assistant refusal/audio and legacy function association are preserved', () => {
  for (const data of [{ refusal: 'No' }, { audio: { id: 'audio_1' } }, { function_call: { name: 'f', arguments: '{}' } }]) {
    const message = freeze({ role: 'assistant', content: null, ...data });
    assert.equal(compatibleChatPayload({ messages: [message] }).messages[0], message);
  }
  assert.equal(compatibleChatPayload({ messages: [{ role: 'function', name: 'f', content: '' }] }).messages[0].content, '(no tool output)');
});
test('non-empty text, opaque values, unknown roles and unknown payloads remain untouched', () => {
  for (const message of [{ role: 'user', content: [{ type: 'future_extension' }] }, { role: 'future_role', content: '' }, { role: 'user', content: { future: true } }]) {
    const payload = freeze({ messages: [message] });
    assert.equal(compatibleChatPayload(payload), payload);
  }
  assert.equal(compatibleChatPayload(undefined), undefined);
  assert.deepEqual(compatibleChatPayload({ unknown: true }), { unknown: true });
});
test('all-empty requests fail explicitly instead of inventing a user instruction', () => {
  assert.throws(() => compatibleChatPayload({ messages: [{ role: 'user', content: '' }] }), /no non-empty messages remain/);
});
test('valid tools, usage flags, headers and controls are preserved without mutation', () => {
  const payload = freeze({ ...valid(), tools: [{ type: 'function', function: { name: 'x', parameters: { type: 'object', properties: {} } } }], stream_options: { include_usage: true }, reasoning_effort: 'max', max_tokens: 64, store: false });
  assert.equal(compatibleChatPayload(payload), payload);
});
