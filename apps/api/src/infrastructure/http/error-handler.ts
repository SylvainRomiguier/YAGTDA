import type { FastifyError, FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';

import { ProjectNotFoundError } from '../../domain/project.js';
import { AssigneeNotMemberError, TicketNotFoundError } from '../../domain/ticket.js';
import { EpicNotFoundError } from '../../domain/epic.js';
import {
  ActiveSprintExistsError,
  InvalidSprintTransitionError,
  SprintNotFoundError,
} from '../../domain/sprint.js';
import {
  AlreadyMemberError,
  InviteEmailMismatchError,
  InviteExpiredError,
  InviteNotFoundError,
} from '../../domain/invite.js';
import {
  CrewNotFoundError,
  LastAdminError,
  NotACrewAdminError,
  NotACrewMemberError,
} from '../../domain/crew.js';
import {
  EmailAlreadyUsedError,
  InvalidCredentialsError,
  InvalidSessionError,
} from '../../domain/user.js';
import { InvalidTicketTransitionError } from '../../domain/ticket.js';

/** Single place mapping domain errors → HTTP (AGENTS.md §2). */
export function errorHandler(
  error: FastifyError | Error,
  _request: FastifyRequest,
  reply: FastifyReply,
): void {
  if (error instanceof EmailAlreadyUsedError) {
    reply.code(409).send({ error: { code: 'email_already_used', message: error.message } });
    return;
  }
  if (error instanceof CrewNotFoundError) {
    reply.code(404).send({ error: { code: 'crew_not_found', message: error.message } });
    return;
  }
  if (error instanceof NotACrewMemberError || error instanceof NotACrewAdminError) {
    reply.code(403).send({ error: { code: 'forbidden', message: error.message } });
    return;
  }
  if (error instanceof LastAdminError) {
    reply.code(409).send({ error: { code: 'last_admin', message: error.message } });
    return;
  }
  if (error instanceof SprintNotFoundError) {
    reply.code(404).send({ error: { code: 'sprint_not_found', message: error.message } });
    return;
  }
  if (error instanceof InvalidSprintTransitionError) {
    reply.code(409).send({ error: { code: 'invalid_sprint_transition', message: error.message } });
    return;
  }
  if (error instanceof ActiveSprintExistsError) {
    reply.code(409).send({ error: { code: 'active_sprint_exists', message: error.message } });
    return;
  }
  if (error instanceof EpicNotFoundError) {
    reply.code(404).send({ error: { code: 'epic_not_found', message: error.message } });
    return;
  }
  if (error instanceof TicketNotFoundError) {
    reply.code(404).send({ error: { code: 'ticket_not_found', message: error.message } });
    return;
  }
  if (error instanceof AssigneeNotMemberError) {
    reply.code(400).send({ error: { code: 'assignee_not_member', message: error.message } });
    return;
  }
  if (error instanceof InvalidTicketTransitionError) {
    reply.code(409).send({ error: { code: 'invalid_ticket_transition', message: error.message } });
    return;
  }
  if (error instanceof ProjectNotFoundError) {
    reply.code(404).send({ error: { code: 'project_not_found', message: error.message } });
    return;
  }
  if (error instanceof InviteNotFoundError) {
    reply.code(404).send({ error: { code: 'invite_not_found', message: error.message } });
    return;
  }
  if (error instanceof InviteExpiredError) {
    reply.code(410).send({ error: { code: 'invite_expired', message: error.message } });
    return;
  }
  if (error instanceof AlreadyMemberError) {
    reply.code(409).send({ error: { code: 'already_member', message: error.message } });
    return;
  }
  if (error instanceof InviteEmailMismatchError) {
    reply.code(403).send({ error: { code: 'email_mismatch', message: error.message } });
    return;
  }
  if (error instanceof InvalidCredentialsError || error instanceof InvalidSessionError) {
    reply.code(401).send({ error: { code: 'invalid_credentials', message: error.message } });
    return;
  }
  if (error instanceof ZodError) {
    reply
      .code(400)
      .send({ error: { code: 'validation_error', message: 'Invalid request body' } });
    return;
  }
  request_log_error(error);
  reply.code(500).send({ error: { code: 'internal_error', message: 'Internal server error' } });
}

function request_log_error(error: Error): void {
  // Logger intentionally silent in MVP; hook a real logger in production config.
  if (process.env.NODE_ENV !== 'test') console.error(error);
}
