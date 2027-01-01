import type { Sprint } from '../domain/sprint.js';

export interface SprintRepository {
  findById(id: string): Promise<Sprint | null>;
  listByProject(projectId: string): Promise<Sprint[]>;
  findActive(projectId: string): Promise<Sprint | null>;
  create(data: { projectId: string; name: string; startsOn?: string | null; endsOn?: string | null }): Promise<Sprint>;
  update(id: string, data: { name?: string; startsOn?: string | null; endsOn?: string | null; status?: Sprint['status'] }): Promise<Sprint>;
}
