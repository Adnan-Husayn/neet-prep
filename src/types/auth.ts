/** Local authentication record (spec Section 2). Single row, id = 'local'. */
export interface AuthRecord {
  id: 'local';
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
