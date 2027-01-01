import "server-only";

import { createHash } from "node:crypto";

export const OWNER_HEADER = "x-play-owner";

/**
 * One-way tag of a student on one assignment (see PlayPayload.owner). Student ids are random UUIDs, so the tag cannot be
 * turned back into one, and it differs per assignment.
 */
export function ownerTag(studentId: string, assignmentId: string): string {
  return createHash("sha256").update(`play-owner:v1:${studentId}:${assignmentId.toLowerCase()}`).digest("hex").slice(0, 32);
}
