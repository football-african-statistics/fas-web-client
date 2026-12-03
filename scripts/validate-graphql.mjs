#!/usr/bin/env node
/**
 * Valida todos los documentos GraphQL del cliente contra el schema REAL de la API.
 *
 *   npm run validate:graphql                 # contra https://api.fas-dev.site/graphql
 *   GRAPHQL_URL=https://… npm run validate:graphql
 *
 * Por qué: la documentación publicada (api.fas-dev.site/docs) no siempre coincide con
 * el schema desplegado. Este script descarga la introspección, extrae cada
 * documento (`query …` / `mutation …`) de src/features/<feature>/api/*.js
 * expandiendo sus fragmentos `${CONST}` y lo valida con graphql-js.
 * Sale con código 1 si algún documento no es válido (apto para CI).
 */
import fs from "node:fs";
import path from "node:path";
import {
  getIntrospectionQuery,
  buildClientSchema,
  parse,
  validate,
} from "graphql";

const API_URL =
  process.env.GRAPHQL_URL ??
  process.env.VITE_API_URL ??
  "https://api.fas-dev.site/graphql";
const ROOT = path.resolve(
  path.dirname(
    new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, "$1"),
  ),
  "..",
);
const FEATURES = path.join(ROOT, "src", "features");

const res = await fetch(API_URL, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ query: getIntrospectionQuery() }),
  signal: AbortSignal.timeout(30_000),
});
const introspection = await res.json();
if (!introspection.data) {
  console.error(
    `No se pudo obtener la introspección de ${API_URL}:`,
    introspection.errors ?? res.status,
  );
  process.exit(2);
}
const schema = buildClientSchema(introspection.data);

const apiFiles = fs.readdirSync(FEATURES).flatMap((feature) => {
  const dir = path.join(FEATURES, feature, "api");
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".js") && !f.includes(".test."))
    .map((f) => path.join(dir, f));
});

let total = 0;
let failed = 0;
for (const file of apiFiles) {
  const src = fs.readFileSync(file, "utf8");
  const consts = {};
  for (const m of src.matchAll(/const (\w+) = `([\s\S]*?)`;/g))
    consts[m[1]] = m[2];
  const expand = (s, depth = 0) =>
    depth > 5
      ? s
      : s.replace(/\$\{(\w+)\}/g, (_, n) => expand(consts[n] ?? "", depth + 1));

  for (const [name, body] of Object.entries(consts)) {
    const text = expand(body).trim();
    if (!/^(query|mutation|subscription)\b/.test(text)) continue;
    total += 1;
    let errors;
    try {
      errors = validate(schema, parse(text));
    } catch (e) {
      errors = [e];
    }
    if (errors.length) {
      failed += 1;
      console.log(
        `✗ ${path.relative(ROOT, file)} :: ${name}\n    ${errors.map((e) => e.message).join("\n    ")}`,
      );
    }
  }
}

console.log(
  `\n${total - failed}/${total} documentos GraphQL válidos contra ${API_URL}`,
);
process.exit(failed ? 1 : 0);
