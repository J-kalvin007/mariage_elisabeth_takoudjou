import { cleanup } from "./helpers";

export default async function globalSetup() {
  await cleanup();
}
