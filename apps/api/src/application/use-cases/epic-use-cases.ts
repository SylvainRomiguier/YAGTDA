import type { EpicPublic } from '@yagtda/shared';

import { EpicNotFoundError, type Epic } from '../../domain/epic.js';
import type { EpicRepository } from '../epic-ports.js';
import type { ProjectRepository } from '../project-ports.js';
import type { CrewAccess } from './crew-use-cases.js';

export class CreateEpic {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly epics: EpicRepository,
  ) {}

  async execute(projectId: string, actorId: string, data: { name: string; color?: string; icon?: string }): Promise<EpicPublic> {
    const project = await this.projects.findById(projectId);
    if (!project) throw new EpicNotFoundError();
    await this.access.requireMember(project.crewId, actorId);
    const epic = await this.epics.create({ projectId, ...data });
    return toPublic(epic);
  }
}

export class ListEpics {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly epics: EpicRepository,
  ) {}

  async execute(projectId: string, actorId: string): Promise<EpicPublic[]> {
    const project = await this.projects.findById(projectId);
    if (!project) throw new EpicNotFoundError();
    await this.access.requireMember(project.crewId, actorId);
    const epics = await this.epics.listByProject(projectId);
    return epics.map(toPublic);
  }
}

export class UpdateEpic {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly epics: EpicRepository,
  ) {}

  async execute(id: string, actorId: string, data: { name?: string; color?: string; icon?: string }): Promise<EpicPublic> {
    const existing = await this.epics.findById(id);
    if (!existing) throw new EpicNotFoundError();
    const project = await this.projects.findById(existing.projectId);
    if (!project) throw new EpicNotFoundError();
    await this.access.requireMember(project.crewId, actorId);
    const epic = await this.epics.update(id, data);
    return toPublic(epic);
  }
}

export class DeleteEpic {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly epics: EpicRepository,
  ) {}

  async execute(id: string, actorId: string): Promise<void> {
    const existing = await this.epics.findById(id);
    if (!existing) throw new EpicNotFoundError();
    const project = await this.projects.findById(existing.projectId);
    if (!project) throw new EpicNotFoundError();
    await this.access.requireMember(project.crewId, actorId);
    await this.epics.delete(id);
  }
}

export function toPublic(epic: Epic): EpicPublic {
  return {
    id: epic.id,
    projectId: epic.projectId,
    name: epic.name,
    color: epic.color,
    icon: epic.icon,
    createdAt: epic.createdAt.toISOString(),
  };
}
