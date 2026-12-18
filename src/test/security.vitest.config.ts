import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Unit-test public form handlers without TanStack's generated RPC transport.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("../", import.meta.url)) } },
  test: {
    include: ["src/test/publicFormDestinationSecurity.cases.ts"],
    maxWorkers: 2,
  },
});