/**
 * Local authentication record (spec Section 2). 'local' is the student's
 * account; 'test' is the developer's test login (shares the same study data).
 */
export interface AuthRecord {
  id: 'local' | 'test';
  username: string;
  displayName: string;
  /** Random per-user salt, hex-encoded. */
  passwordSalt: string;
  /** Salted SHA-256 hash, hex-encoded. The plain-text password is never stored. */
  passwordHash: string;
  /** Persistent local session token; null when signed out. */
  sessionToken: string | null;
  /**
   * ISO timestamp of the last password change.
   * null while the seeded default password is still in use — drives the
   * one-time "change your default password" nudge.
   */
  passwordChangedAt: string | null;
  passwordNudgeDismissed: boolean;
  createdAt: string;
  updatedAt: string;
}
