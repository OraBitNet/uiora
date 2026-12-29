import path from "node:path";

export const PEER_PACKAGES = new Set(["react", "react-dom", "next"]);
const RESOLVE_SUFFIXES = [
  "",
  ".ts",
  ".tsx",
  ".css",
  ".module.css",
  "/index.ts",
  "/index.tsx",
];

export function specifiersOf(source) {
  const found = new Set();
  for (const pattern of [
    /\bfrom\s+["']([^"']+)["']/g,
    /\bimport\s+["']([^"']+)["']/g,
    /\b(?:import|require)\s*\(\s*["']([^"']+)["']/g,
  ]) {
    for (const match of source.matchAll(pattern)) found.add(match[1]);
  }
  return [...found];
}

export function packageNameOf(specifier) {
  const parts = specifier.split("/");
  return specifier.startsWith("@") ? parts.slice(0, 2).join("/") : parts[0];
}

export async function resolveRelative(fromFile, specifier, exists) {
  const base = path.posix.join(path.posix.dirname(fromFile), specifier);
  for (const suffix of RESOLVE_SUFFIXES) {
    if (await exists(base + suffix)) return base + suffix;
  }
  return null;
}
