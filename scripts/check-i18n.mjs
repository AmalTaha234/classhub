// Checks that every translation key used in the code exists in BOTH
// messages/en.json and messages/ar.json, and that the two files have the same keys.
// Usage: node scripts/check-i18n.mjs
import fs from "node:fs";
import path from "node:path";

const en = JSON.parse(fs.readFileSync("messages/en.json", "utf8"));
const ar = JSON.parse(fs.readFileSync("messages/ar.json", "utf8"));

const flatten = (obj, prefix = "") =>
  Object.entries(obj).flatMap(([k, v]) =>
    typeof v === "object" ? flatten(v, `${prefix}${k}.`) : [`${prefix}${k}`]);
const enKeys = new Set(flatten(en));
const arKeys = new Set(flatten(ar));
const has = (keys, key) => keys.has(key) || [...keys].some((k) => k.startsWith(`${key}.`));

const problems = [];
for (const k of enKeys) if (!arKeys.has(k)) problems.push(`missing in ar.json: ${k}`);
for (const k of arKeys) if (!enKeys.has(k)) problems.push(`missing in en.json: ${k}`);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "node_modules" || e.name.startsWith(".") ? [] : walk(p);
    return /\.tsx?$/.test(e.name) ? [p] : [];
  });
}

for (const file of [...walk("app"), ...walk("components")]) {
  const src = fs.readFileSync(file, "utf8");
  // const t = useTranslations("ns")  /  const t = await getTranslations("ns")
  // A file can declare the same name in several components, so keep every namespace.
  const vars = new Map();
  const add = (n, ns) => vars.set(n, new Set([...(vars.get(n) ?? []), ns]));
  for (const m of src.matchAll(/const (\w+) = (?:await )?(?:useTranslations|getTranslations)\("([\w.]+)"\)/g)) add(m[1], m[2]);
  for (const m of src.matchAll(/\[([\w, ]+)\] = await Promise\.all\(\[([^\]]+)\]\)/g)) {
    const names = m[1].split(",").map((s) => s.trim());
    const nss = [...m[2].matchAll(/getTranslations\("([\w.]+)"\)/g)].map((x) => x[1]);
    names.forEach((n, i) => nss[i] && add(n, nss[i]));
  }
  for (const [name, namespaces] of vars) {
    const re = new RegExp(`\\b${name}\\("([\\w.]+)"`, "g");
    for (const m of src.matchAll(re)) {
      if (![...namespaces].some((ns) => has(enKeys, `${ns}.${m[1]}`))) {
        problems.push(`${file}: ${[...namespaces].join("|")}.${m[1]} not in en.json`);
      }
    }
  }
}

if (problems.length) {
  console.log(problems.join("\n"));
  process.exit(1);
}
console.log(`i18n OK: ${enKeys.size} keys, same in English and Arabic.`);
