import type { Epic } from '../domain/epic.js';

export interface EpicRepository {
  findById(id: string): Promise<Epic | null>;
  listByProject(projectId: string): Promise<Epic[]>;
  create(data: { projectId: string; name: string; color?: string; icon?: string }): Promise<Epic>;
  update(id: string, data: { name?: string; color?: string; icon?: string }): Promise<Epic>;
  delete(id: string): Promise<void>;
}
