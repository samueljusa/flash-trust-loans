import { createServerFn } from "@tanstack/react-start";

// Returns only the public URL + publishable key (safe for browsers). The secret key never leaves the server.
export const getPublicDbConfig = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["FLASHPRET_DB_URL"] ?? "";
  const key = process.env["FLASHPRET_DB_PUBLISHABLE_KEY"] ?? "";
  return { url: url.trim().replace(/\/+$/, ""), key: key.trim() };
});
