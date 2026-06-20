import { describe, expect, it, vi } from 'vitest';
import {
  createAIChatSession,
  updateAIChatSession,
} from '../../src/data/ai-chat-sessions-repository.js';

function fakeDeps() {
  return {
    db: { name: 'db' },
    collection: vi.fn((...args) => ({ kind: 'collection', args })),
    doc: vi.fn((...args) => ({ kind: 'doc', args })),
    addDoc: vi.fn(async () => ({ id: 'session-1' })),
    updateDoc: vi.fn(async () => undefined),
  };
}

describe('ai chat sessions repository', () => {
  it('creates sessions in aiChatSessions', async () => {
    const deps = fakeDeps();

    await expect(createAIChatSession({ messages: [] }, deps)).resolves.toEqual({ id: 'session-1' });

    expect(deps.collection).toHaveBeenCalledWith(deps.db, 'aiChatSessions');
    expect(deps.addDoc).toHaveBeenCalledWith({ kind: 'collection', args: [deps.db, 'aiChatSessions'] }, { messages: [] });
  });

  it('updates sessions by id', async () => {
    const deps = fakeDeps();

    await expect(updateAIChatSession('session-1', { closed: true }, deps))
      .resolves.toEqual({ id: 'session-1', closed: true });

    expect(deps.doc).toHaveBeenCalledWith(deps.db, 'aiChatSessions', 'session-1');
    expect(deps.updateDoc).toHaveBeenCalled();
  });
});
