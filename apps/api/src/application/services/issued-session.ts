import type { PublicUser } from '@yagtda/shared';

import type { Session } from '../ports.js';

export interface IssuedSession {
  user: PublicUser;
  session: Session;
}
