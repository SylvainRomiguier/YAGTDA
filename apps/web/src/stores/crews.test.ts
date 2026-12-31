import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPinia, setActivePinia } from 'pinia';

import * as crewsApi from '../api/crews.js';
import { useCrewsStore } from './crews.js';

vi.mock('../api/crews.js');

const crew = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Dock crew',
  createdAt: new Date().toISOString(),
  myRole: 'admin' as const,
};

const member = {
  user: {
    id: '22222222-2222-4222-8222-222222222222',
    email: 'bob@example.com',
    displayName: 'Bob',
    createdAt: new Date().toISOString(),
  },
  role: 'member' as const,
  joinedAt: new Date().toISOString(),
};

beforeEach(() => {
  setActivePinia(createPinia());
  vi.resetAllMocks();
});

describe('crews store', () => {
  it('loads and creates crews', async () => {
    vi.mocked(crewsApi.listMyCrews).mockResolvedValue([crew]);
    const store = useCrewsStore();
    await store.loadCrews();
    expect(store.crews).toHaveLength(1);
    expect(store.loaded).toBe(true);

    vi.mocked(crewsApi.createCrew).mockResolvedValue({ ...crew, id: '33333333-3333-4333-8333-333333333333', name: 'Second' });
    const created = await store.createCrew('Second');
    expect(store.crews).toHaveLength(2);
    expect(created.name).toBe('Second');
  });

  it('loads crew detail (members + invites)', async () => {
    vi.mocked(crewsApi.listMyCrews).mockResolvedValue([crew]);
    vi.mocked(crewsApi.listMembers).mockResolvedValue([member]);
    vi.mocked(crewsApi.listInvites).mockResolvedValue([]);
    const store = useCrewsStore();
    await store.loadCrewDetail(crew.id);
    expect(store.members).toHaveLength(1);
    expect(store.members[0]!.user.email).toBe('bob@example.com');
  });

  it('removes a member locally after the api call', async () => {
    vi.mocked(crewsApi.listMyCrews).mockResolvedValue([crew]);
    vi.mocked(crewsApi.listMembers).mockResolvedValue([member]);
    vi.mocked(crewsApi.listInvites).mockResolvedValue([]);
    vi.mocked(crewsApi.removeMember).mockResolvedValue(undefined);
    const store = useCrewsStore();
    await store.loadCrewDetail(crew.id);
    await store.removeMember(crew.id, member.user.id);
    expect(store.members).toHaveLength(0);
  });

  it('joins by token and reloads crews', async () => {
    vi.mocked(crewsApi.acceptInvite).mockResolvedValue({ crewId: crew.id });
    vi.mocked(crewsApi.listMyCrews).mockResolvedValue([crew]);
    const store = useCrewsStore();
    const crewId = await store.joinByToken('tok');
    expect(crewId).toBe(crew.id);
    expect(store.crews).toHaveLength(1);
  });
});
