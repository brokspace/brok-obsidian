// Run by `npm version` at the repository root: copies the new version into
// both manifest.json files and records the minimum Obsidian version it needs in
// both versions.json files. The community store reads the root copies.
import { readFileSync, writeFileSync } from 'node:fs';

const target = process.env.npm_package_version;
const manifest = JSON.parse(readFileSync('plugin/manifest.json', 'utf8'));
const { minAppVersion } = manifest;
manifest.version = target;

const versions = JSON.parse(readFileSync('plugin/versions.json', 'utf8'));
versions[target] = minAppVersion;

for (const dir of ['plugin', '.']) {
  writeFileSync(`${dir}/manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
  writeFileSync(`${dir}/versions.json`, `${JSON.stringify(versions, null, 2)}\n`);
}
