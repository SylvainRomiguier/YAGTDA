/** Project domain — no I/O imports (AGENTS.md §2). */

export interface Project {
  id: string;
  crewId: string;
  name: string;
  color: string | null;
  description: string | null;
  createdAt: Date;
}

export class ProjectNotFoundError extends Error {
  constructor() {
    super('Project not found');
    this.name = 'ProjectNotFoundError';
  }
}
