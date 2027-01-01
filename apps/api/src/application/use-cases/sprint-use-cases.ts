import type { SprintPublic } from '@yagtda/shared';

import {
  ActiveSprintExistsError,
  InvalidSprintTransitionError,
  SprintNotFoundError,
  canTransitionSprint,
  type Sprint,
} from '../../domain/sprint.js';
import type { SprintRepository } from '../sprint-ports.js';
import type { ProjectRepository } from '../project-ports.js';
import type { CrewAccess } from './crew-use-cases.js';

export class CreateSprint {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly sprints: SprintRepository,
  ) {}

  async execute(projectId: string, actorId: string, data: { name: string; startsOn?: string; endsOn?: string }): Promise<SprintPublic> {
    const project = await this.projects.findById(projectId);
    if (!project) throw new SprintNotFoundError();
    await this.access.requireMember(project.crewId, actorId);
    const sprint = await this.sprints.create({ projectId, ...data });
    return toPublic(sprint);
  }
}

export class ListSprints {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly sprints: SprintRepository,
  ) {}

  async execute(projectId: string, actorId: string): Promise<SprintPublic[]> {
    const project = await this.projects.findById(projectId);
    if (!project) throw new SprintNotFoundError();
    await this.access.requireMember(project.crewId, actorId);
    const sprints = await this.sprints.listByProject(projectId);
    return sprints.map(toPublic);
  }
}

export class UpdateSprint {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly sprints: SprintRepository,
  ) {}

  async execute(id: string, actorId: string, data: { name?: string; startsOn?: string | null; endsOn?: string | null; status?: Sprint['status'] }): Promise<SprintPublic> {
    const existing = await this.sprints.findById(id);
    if (!existing) throw new SprintNotFoundError();
    const project = await this.projects.findById(existing.projectId);
    if (!project) throw new SprintNotFoundError();
    await this.access.requireMember(project.crewId, actorId);

    if (data.status && data.status !== existing.status) {
      if (!canTransitionSprint(existing.status, data.status)) {
        throw new InvalidSprintTransitionError();
      }
      if (data.status === 'active') {
        const active = await this.sprints.findActive(existing.projectId);
        if (active && active.id !== id) throw new ActiveSprintExistsError();
      }
    }

    const sprint = await this.sprints.update(id, data);
    return toPublic(sprint);
  }
}

export function toPublic(sprint: Sprint): SprintPublic {
  return {
    id: sprint.id,
    projectId: sprint.projectId,
    name: sprint.name,
    startsOn: sprint.startsOn,
    endsOn: sprint.endsOn,
    status: sprint.status,
    createdAt: sprint.createdAt.toISOString(),
  };
}
