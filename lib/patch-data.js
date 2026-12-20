import fs from "node:fs";

// Declarative patch catalog lives outside the engine. Keep one patch per line so
// upstream matcher changes stay reviewable without burying the runtime in 3.5k lines.
function revive(_key, value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return value;
  if (Object.keys(value).length === 2 && typeof value.$regexp === "string" && typeof value.$flags === "string") {
    return new RegExp(value.$regexp, value.$flags);
  }
  return value;
}

export const ALL_PATCHES = JSON.parse(
  fs.readFileSync(new URL("./patch-data.json", import.meta.url), "utf8"),
  revive,
);
