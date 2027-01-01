import type { ProjectPublic } from '@yagtda/shared';

import { ProjectNotFoundError, type Project } from '../../domain/project.js';
import type { ProjectRepository } from '../project-ports.js';
import type { CrewAccess } from './crew-use-cases.js';

export class CreateProject {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
  ) {}

  async execute(crewId: string, actorId: string, data: { name: string; color?: string; description?: string }): Promise<ProjectPublic> {
    await this.access.requireMember(crewId, actorId);
    const project = await this.projects.create({ crewId, ...data });
    return toPublic(project);
  }
}

export class ListProjects {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
  ) {}

  async execute(crewId: string, actorId: string): Promise<ProjectPublic[]> {
    await this.access.requireMember(crewId, actorId);
    const projects = await this.projects.listByCrew(crewId);
    return projects.map(toPublic);
  }
}

export class GetProject {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
  ) {}

  async execute(id: string, actorId: string): Promise<ProjectPublic> {
    const project = await this.projects.findById(id);
    if (!project) throw new ProjectNotFoundError();
    await this.access.requireMember(project.crewId, actorId);
    return toPublic(project);
  }
}

export class UpdateProject {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
  ) {}

  async execute(id: string, actorId: string, data: { name?: string; color?: string; description?: string }): Promise<ProjectPublic> {
    const existing = await this.projects.findById(id);
    if (!existing) throw new ProjectNotFoundError();
    await this.access.requireAdmin(existing.crewId, actorId);
    const project = await this.projects.update(id, data);
    return toPublic(project);
  }
}

export class DeleteProject {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
  ) {}

  async execute(id: string, actorId: string): Promise<void> {
    const existing = await this.projects.findById(id);
    if (!existing) throw new ProjectNotFoundError();
    await this.access.requireAdmin(existing.crewId, actorId);
    await this.projects.delete(id);
  }
}

export function toPublic(project: Project): ProjectPublic {
  return {
    id: project.id,
    crewId: project.crewId,
    name: project.name,
    color: project.color,
    description: project.description,
    createdAt: project.createdAt.toISOString(),
  };
}
