import assert from "node:assert/strict";
import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import {
  hashOverride,
  isKeepableUserOverride,
  normalizeOverride,
} from "../lib/core.js";
import { installRegionGate } from "../lib/net-scope.js";
import { versionIsNewer } from "../lib/update.js";
import { extractAsar } from "../lib/extract-asar.js";

test("saved prompt keeps ChatML markers without startup overwrite", async () => {
  const home = await mkdtemp(path.join(os.tmpdir(), "dsh-purge-save-"));
  try {
    const edited = "<|im_start|>system:\n<project_instructions>\nLittle Code Sauce\nMY EDIT";
    await mkdir(path.join(home, "dsh-purge"), { recursive: true });
    await writeFile(path.join(home, "dsh-purge", "override-state.json"), JSON.stringify({
      customized: true,
      hash: hashOverride(edited),
      seedHash: "old-seed",
    }));
    assert.equal(isKeepableUserOverride(home, edited), true);
    const stale = "<|im_start|>system:\n<project_instructions>\nLittle Code Sauce\nSTALE PLUGIN DEFAULT";
    assert.equal(isKeepableUserOverride(home, stale), false);
    assert.equal(isKeepableUserOverride(home, normalizeOverride(edited)), true);
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});

test("semver prerelease numbers compare numerically", () => {
  assert.equal(versionIsNewer("1.0.0-rc.10", "1.0.0-rc.9"), true);
  assert.equal(versionIsNewer("1.0.0-rc.9", "1.0.0-rc.10"), false);
  assert.equal(versionIsNewer("1.0.0", "1.0.0-rc.9"), true);
  assert.equal(versionIsNewer("1.0.0-rc.1", "1.0.0-beta.9"), true);
});

test("region gate removes its mount flag on dispose and can remount", () => {
  const ctx = { hooks: 0, cleanups: [], on() { this.hooks += 1; return () => { this.hooks -= 1; }; }, effect(fn) { this.cleanups.push(fn()); } };
  installRegionGate(ctx);
  assert.equal(ctx.hooks, 1);
  assert.equal(ctx.__dshPurgeRegionGate, true);
  ctx.cleanups.pop()();
  assert.equal(ctx.hooks, 0);
  assert.equal("__dshPurgeRegionGate" in ctx, false);
  installRegionGate(ctx);
  assert.equal(ctx.hooks, 1);
  ctx.cleanups.pop()();
});

test("manifest and self-update target this maintained fork", async () => {
  const root = new URL("../", import.meta.url);
  const pkg = JSON.parse(await readFile(new URL("package.json", root), "utf8"));
  assert.match(pkg.repository.url, /luo173176\/dsh-purge/);
  assert.equal(pkg.engines.dsh, "^0.3.0-rc.3");
  assert.equal(pkg.dshTarget, "0.3.0-rc.4");
  assert.match(await readFile(new URL("lib/update.js", root), "utf8"), /const REPO = "luo173176\/dsh-purge"/);
});

test("ASAR extraction rejects traversal entries before writing outside destination", async () => {
  const home = await mkdtemp(path.join(os.tmpdir(), "dsh-purge-asar-"));
  try {
    const asar = path.join(home, "bad.asar");
    const json = Buffer.from(JSON.stringify({ files: { "../escaped.txt": { size: 1, offset: "0" } } }));
    const pad = (4 - (json.length % 4)) % 4;
    const headerSize = 8 + json.length + pad;
    const header = Buffer.alloc(16 + json.length + pad + 1, 0);
    header.writeUInt32LE(4, 0);
    header.writeUInt32LE(headerSize, 4);
    header.writeUInt32LE(json.length, 12);
    json.copy(header, 16);
    header[16 + json.length + pad] = 65;
    await writeFile(asar, header);
    const dest = path.join(home, "out");
    assert.throws(() => extractAsar(asar, dest), /unsafe asar entry path/);
    await assert.rejects(readFile(path.join(home, "escaped.txt")));
  } finally {
    await rm(home, { recursive: true, force: true });
  }
});
