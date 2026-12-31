import type { Project } from '../domain/project.js';

export interface ProjectRepository {
  findById(id: string): Promise<Project | null>;
  listByCrew(crewId: string): Promise<Project[]>;
  create(data: { crewId: string; name: string; color?: string; description?: string }): Promise<Project>;
  update(id: string, data: { name?: string; color?: string; description?: string }): Promise<Project>;
  delete(id: string): Promise<void>;
}
