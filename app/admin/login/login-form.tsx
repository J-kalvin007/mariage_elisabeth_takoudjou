"use client";

import { useActionState } from "react";
import { loginAction, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, null);
  return (
    <form action={action} className="surface mt-8 w-full p-6 sm:p-8">
      <label className="block">
        <span className="field-label">Adresse email</span>
        <input className="field" type="email" name="email" autoComplete="username" required defaultValue={state?.email ?? ""} />
      </label>
      <label className="mt-5 block">
        <span className="field-label">Mot de passe</span>
        <input className="field" type="password" name="password" autoComplete="current-password" required />
      </label>
      <button type="submit" className="btn btn-primary mt-7 w-full" disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </button>
      <p role="alert" className="field-error">
        {state?.error}
      </p>
    </form>
  );
}
