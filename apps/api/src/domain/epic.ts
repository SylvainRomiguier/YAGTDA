/** Epic domain — no I/O imports (AGENTS.md §2). */

export interface Epic {
  id: string;
  projectId: string;
  name: string;
  color: string | null;
  icon: string | null;
  createdAt: Date;
}

export class EpicNotFoundError extends Error {
  constructor() {
    super('Epic not found');
    this.name = 'EpicNotFoundError';
  }
}
