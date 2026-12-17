import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
export default [
  { ignores: [
    "**/node_modules/**", "**/.next/**", "**/out/**", "**/public/**", "**/build/**", "**/next-env.d.ts",
    // Local prototype already excluded by landing-page/.gitignore.
    "landing-page/src/components/novo-estilo/**",
  ] },
  ...nextCoreWebVitals,
  { settings: { next: { rootDir: [path.join(root, "core"), path.join(root, "landing-page")] } } },
];
