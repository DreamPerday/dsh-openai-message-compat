/** Deterministic OpenAI Chat Completions wire normalization. No session mutation or I/O. */
const EMPTY_TOOL_OUTPUT = '(no tool output)';
const isBlankText = (part) => part && part.type === 'text' && typeof part.text === 'string' && part.text.trim().length === 0;
function emptyContent(content) {
  return content == null || (typeof content === 'string' && content.trim().length === 0)
    || (Array.isArray(content) && content.length === 0);
}
function auxiliaryAssistantContent(message) {
  return (Array.isArray(message.tool_calls) && message.tool_calls.length > 0)
    || (message.function_call && typeof message.function_call === 'object')
    || (typeof message.refusal === 'string' && message.refusal.trim().length > 0)
    || (message.audio && typeof message.audio === 'object');
}

/**
 * Drop content-free instruction/user/assistant messages; preserve tool-call pairs.
 * Keep unknown content kinds unchanged: guessing that a future modality is empty is unsafe.
 * Return the original object when no repair is needed, otherwise a detached wire copy.
 */
export function normalizeChatPayload(payload) {
  const stats = { dropped: 0, droppedByRole: {}, emptyToolResults: 0, blankTextParts: 0, assistantToolContents: 0 };
  if (!payload || typeof payload !== 'object' || !Array.isArray(payload.messages)) return { payload, stats };
  let changed = false;
  const messages = [];
  for (const original of payload.messages) {
    if (!original || typeof original !== 'object') { messages.push(original); continue; }
    let message = original;
    if (Array.isArray(message.content) && message.content.some(isBlankText)) {
      const content = message.content.filter(part => !isBlankText(part));
      stats.blankTextParts += message.content.length - content.length;
      message = { ...message, content };
      changed = true;
    }
    if (emptyContent(message.content)) {
      const role = message.role;
      if (role === 'tool' || role === 'function') {
        // Never drop a tool result: that would break its preceding call/result association.
        message = { ...message, content: EMPTY_TOOL_OUTPUT };
        stats.emptyToolResults++;
        changed = true;
      } else if (role === 'assistant' && auxiliaryAssistantContent(message)) {
        // Tool-only assistant messages are valid. In particular, do not drop their calls.
        if (message.content !== null) {
          message = { ...message, content: null };
          stats.assistantToolContents++;
          changed = true;
        }
      } else if (['system', 'developer', 'user', 'assistant'].includes(role)) {
        stats.dropped++;
        stats.droppedByRole[role] = (stats.droppedByRole[role] ?? 0) + 1;
        changed = true;
        continue;
      }
    }
    messages.push(message);
  }
  return { payload: changed ? { ...payload, messages } : payload, stats };
}

/** SDK onPayload hook; the returned object alone enters provider serialization. */
export function compatibleChatPayload(payload) {
  const normalized = normalizeChatPayload(payload).payload;
  if (Array.isArray(normalized?.messages) && normalized.messages.length === 0) {
    throw new Error('Message compatibility: no non-empty messages remain; submit a non-empty user message.');
  }
  return normalized;
}
