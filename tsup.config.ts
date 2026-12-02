import { defineConfig } from "tsup";

export default defineConfig({
  // Modules such as node:sqlite require the node: prefix at runtime.
  removeNodeProtocol: false,
});
