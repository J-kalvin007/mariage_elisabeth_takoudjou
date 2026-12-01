"use server";

import { redirect } from "next/navigation";
import { login } from "@/lib/server/auth/session";
import { clientIp } from "@/lib/server/request";
import { adminLoginSchema } from "@/lib/validation/forms";

export type LoginState = { error: string; email: string } | null;

export async function loginAction(_: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "");
  const parsed = adminLoginSchema.safeParse({ email, password: formData.get("password") ?? "" });
  if (!parsed.success) return { error: "Identifiants incorrects.", email };

  const outcome = await login(parsed.data.email, parsed.data.password, await clientIp());
  if (!outcome.ok) {
    // Same wording whether the account exists or not.
    return {
      error:
        outcome.reason === "invalid"
          ? "Identifiants incorrects."
          : "Trop de tentatives. Réessayez dans une quinzaine de minutes.",
      email,
    };
  }
  redirect("/admin");
}
