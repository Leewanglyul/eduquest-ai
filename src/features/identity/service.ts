import "server-only";

import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isInfrastructureAuthError } from "@/features/auth/lockout";
import { TemporaryError, technicalCode } from "@/lib/temporary-error";
import { IdentityError } from "./errors";
import { findProfileByUserId } from "./queries";
import type { IdentityProfile } from "./types";

export async function requireAuthenticatedUserId(): Promise<string> {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  // An Auth outage, a rate limit or a timeout says nothing about the session: never report it as "signed out".
  // (AuthUnknownError: the answer was not one of Auth's own, for example an error page of a proxy in front of it.)
  if (error && (isInfrastructureAuthError(error) || error.name === "AuthUnknownError")) throw new TemporaryError(technicalCode(error));

  if (error || !user) {
    throw new IdentityError("UNAUTHENTICATED", "로그인이 필요합니다.");
  }

  return user.id;
}

export async function requireActiveProfile(): Promise<IdentityProfile> {
  const supabase = await createSupabaseServerClient();
  const userId = await requireAuthenticatedUserId();

  const profile = await findProfileByUserId(supabase, userId);
  if (!profile) {
    throw new IdentityError("PROFILE_NOT_FOUND", "프로필을 찾을 수 없습니다.");
  }

  if (profile.status !== "active") {
    throw new IdentityError("PROFILE_SUSPENDED", "비활성 상태의 계정입니다.");
  }

  return profile;
}
