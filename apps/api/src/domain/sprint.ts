/** Sprint domain — no I/O imports (AGENTS.md §2). */

export const SPRINT_STATUSES = ['planned', 'active', 'closed'] as const;
export type SprintStatus = (typeof SPRINT_STATUSES)[number];

export interface Sprint {
  id: string;
  projectId: string;
  name: string;
  startsOn: string | null;
  endsOn: string | null;
  status: SprintStatus;
  createdAt: Date;
}

/** planned → active → closed; active can go back to planned (pause). */
const TRANSITIONS: Record<SprintStatus, SprintStatus[]> = {
  planned: ['active', 'closed'],
  active: ['planned', 'closed'],
  closed: [],
};

export function canTransitionSprint(from: SprintStatus, to: SprintStatus): boolean {
  return TRANSITIONS[from].includes(to);
}

export class SprintNotFoundError extends Error {
  constructor() {
    super('Sprint not found');
    this.name = 'SprintNotFoundError';
  }
}

export class InvalidSprintTransitionError extends Error {
  constructor() {
    super('Invalid sprint status transition');
    this.name = 'InvalidSprintTransitionError';
  }
}

export class ActiveSprintExistsError extends Error {
  constructor() {
    super('A sprint is already active in this project');
    this.name = 'ActiveSprintExistsError';
  }
}
