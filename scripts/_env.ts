/** Loads .env.local then .env for CLI scripts (Next.js does this for the app). */
for (const file of [".env.local", ".env"]) {
  try {
    process.loadEnvFile(file);
  } catch {
    /* file absent: ignore */
  }
}
