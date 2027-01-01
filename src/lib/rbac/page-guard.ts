import "server-only";

import { redirect } from "next/navigation";
import { TemporaryError } from "@/lib/temporary-error";
import { requireTeacherArea } from "./guards";

export const TEACHER_SIGN_IN_PATH = "/teacher/sign-in";

/**
 * Single entry point for every authenticated /teacher/** page (dashboard, classrooms,
 * provisioning, enrollment): teacher or admin per profiles.role, otherwise redirect to sign-in.
 * Only /teacher/sign-in is exempt.
 */
export async function requireTeacherAreaPage() {
  try {
    return await requireTeacherArea();
  } catch (err) {
    if (err instanceof TemporaryError) throw err; // shown by app/error.tsx: signing in again would not help
    redirect(TEACHER_SIGN_IN_PATH);
  }
}
