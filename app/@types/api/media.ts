declare global {
  /** What is left of the hourly upload limit. Admins have none: `unlimited`, and the rest is zero. */
  type MediaUploadQuota = { unlimited: boolean; limit: number; remaining: number; resetsAt: string | null };
}

export {};
