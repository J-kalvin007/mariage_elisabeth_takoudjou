import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { classifyError, isErrorKind } from "@/lib/errors/content";
import { sanitize, sanitizePath } from "@/lib/errors/sanitize";

describe("capture des erreurs", () => {
  it("masque emails, jetons, secrets et paramètres SQL", () => {
    const out = sanitize(
      "Failed query: select 1\nparams: ama@example.com,secret\nami@exemple.tg postgres://user:motdepasse@host/db /r/AbCdEfGhIjKlMnOp key=" + "x".repeat(40),
    );
    for (const secret of ["ama@example.com", "ami@exemple.tg", "motdepasse", "AbCdEfGhIjKlMnOp", "x".repeat(40)]) {
      assert.ok(!out.includes(secret), secret);
    }
  });
  it("retire les paramètres d'URL", () => {
    assert.equal(sanitizePath("/api/invitation/pdf?t=abc.def"), "/api/invitation/pdf");
  });
  it("classe les erreurs vers le bon écran", () => {
    assert.equal(classifyError(Object.assign(new Error("x"), { digest: "123" })), "500");
    assert.equal(classifyError(new Error("Loading chunk 12 failed")), "update");
    assert.equal(classifyError(new TypeError("Failed to fetch")), "network");
    assert.equal(classifyError(new Error("cannot read properties of undefined")), "crash");
    assert.equal(classifyError("texte brut"), "crash");
    assert.equal(isErrorKind("404"), true);
    assert.equal(isErrorKind("toString"), false);
  });
});
