import type { MoveTicketInput, TicketFilters, TicketPublic, UpdateTicketInput } from '@yagtda/shared';

import {
  AssigneeNotMemberError,
  InvalidTicketTransitionError,
  TicketNotFoundError,
  canTransition,
  type Ticket,
} from '../../domain/ticket.js';
import { EpicNotFoundError } from '../../domain/epic.js';
import { SprintNotFoundError } from '../../domain/sprint.js';
import type { ProjectRepository } from '../project-ports.js';
import type { TicketCreateData, TicketRepository } from '../ticket-ports.js';
import type { CrewMemberRepository } from '../crew-ports.js';
import type { EpicRepository } from '../epic-ports.js';
import type { SprintRepository } from '../sprint-ports.js';
import type { CrewAccess } from './crew-use-cases.js';

/** Epic/sprint must exist and belong to the same project (no cross-crew links). */
async function validateReferences(
  epics: EpicRepository,
  sprints: SprintRepository,
  projectId: string,
  refs: { epicId?: string | null; sprintId?: string | null },
): Promise<void> {
  if (refs.epicId) {
    const epic = await epics.findById(refs.epicId);
    if (!epic || epic.projectId !== projectId) throw new EpicNotFoundError();
  }
  if (refs.sprintId) {
    const sprint = await sprints.findById(refs.sprintId);
    if (!sprint || sprint.projectId !== projectId) throw new SprintNotFoundError();
  }
}

export class CreateTicket {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly members: CrewMemberRepository,
    private readonly tickets: TicketRepository,
    private readonly epics: EpicRepository,
    private readonly sprints: SprintRepository,
  ) {}

  async execute(projectId: string, actorId: string, data: Omit<TicketCreateData, 'projectId'>): Promise<TicketPublic> {
    const project = await this.projects.findById(projectId);
    if (!project) throw new TicketNotFoundError();
    await this.access.requireMember(project.crewId, actorId);
    if (data.assigneeId) {
      const member = await this.members.find(project.crewId, data.assigneeId);
      if (!member) throw new AssigneeNotMemberError();
    }
    await validateReferences(this.epics, this.sprints, projectId, data);
    const ticket = await this.tickets.create({ ...data, projectId });
    return toPublic(ticket);
  }
}

export class ListTickets {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly tickets: TicketRepository,
  ) {}

  async execute(projectId: string, actorId: string, filters: TicketFilters): Promise<TicketPublic[]> {
    const project = await this.projects.findById(projectId);
    if (!project) throw new TicketNotFoundError();
    await this.access.requireMember(project.crewId, actorId);
    const tickets = await this.tickets.listByProject(projectId, filters);
    return tickets.map(toPublic);
  }
}

export class UpdateTicket {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly members: CrewMemberRepository,
    private readonly tickets: TicketRepository,
    private readonly epics: EpicRepository,
    private readonly sprints: SprintRepository,
  ) {}

  async execute(id: string, actorId: string, data: UpdateTicketInput): Promise<TicketPublic> {
    const existing = await this.tickets.findById(id);
    if (!existing) throw new TicketNotFoundError();
    const project = await this.projects.findById(existing.projectId);
    if (!project) throw new TicketNotFoundError();
    await this.access.requireMember(project.crewId, actorId);

    if (data.assigneeId) {
      const member = await this.members.find(project.crewId, data.assigneeId);
      if (!member) throw new AssigneeNotMemberError();
    }
    if (data.status && !canTransition(existing.status, data.status)) {
      throw new InvalidTicketTransitionError();
    }
    await validateReferences(this.epics, this.sprints, existing.projectId, data);

    const ticket = await this.tickets.update(id, data);
    return toPublic(ticket);
  }
}

export class MoveTicket {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly tickets: TicketRepository,
  ) {}

  async execute(id: string, actorId: string, input: MoveTicketInput): Promise<TicketPublic> {
    const existing = await this.tickets.findById(id);
    if (!existing) throw new TicketNotFoundError();
    const project = await this.projects.findById(existing.projectId);
    if (!project) throw new TicketNotFoundError();
    await this.access.requireMember(project.crewId, actorId);
    if (!canTransition(existing.status, input.status)) {
      throw new InvalidTicketTransitionError();
    }
    const ticket = await this.tickets.update(id, { status: input.status, position: input.position });
    return toPublic(ticket);
  }
}

export class DeleteTicket {
  constructor(
    private readonly access: CrewAccess,
    private readonly projects: ProjectRepository,
    private readonly tickets: TicketRepository,
  ) {}

  async execute(id: string, actorId: string): Promise<void> {
    const existing = await this.tickets.findById(id);
    if (!existing) throw new TicketNotFoundError();
    const project = await this.projects.findById(existing.projectId);
    if (!project) throw new TicketNotFoundError();
    await this.access.requireMember(project.crewId, actorId);
    await this.tickets.delete(id);
  }
}

export function toPublic(ticket: Ticket): TicketPublic {
  return {
    id: ticket.id,
    projectId: ticket.projectId,
    number: ticket.number,
    title: ticket.title,
    description: ticket.description,
    type: ticket.type,
    status: ticket.status,
    priority: ticket.priority,
    estimateHours: ticket.estimateHours,
    assigneeId: ticket.assigneeId,
    epicId: ticket.epicId,
    sprintId: ticket.sprintId,
    position: ticket.position,
    createdAt: ticket.createdAt.toISOString(),
    updatedAt: ticket.updatedAt.toISOString(),
  };
}
