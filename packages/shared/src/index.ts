/**
 * @yagtda/shared — single source of truth for zod schemas + inferred types
 * shared by the API (validation) and the web client (typing). See AGENTS.md §4.
 */
export const SHARED_PACKAGE = '@yagtda/shared';

export * from './auth.js';
export * from './crew.js';
export * from './invite.js';
export * from './project.js';
export * from './ticket.js';
export * from './epic.js';
export * from './sprint.js';
