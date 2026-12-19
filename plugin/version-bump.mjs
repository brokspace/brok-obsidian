// Run by `npm version`: copies the new version into manifest.json and records
// the minimum Obsidian version it needs in versions.json.
import { readFileSync, writeFileSync } from 'node:fs';

const target = process.env.npm_package_version;
const manifest = JSON.parse(readFileSync('manifest.json', 'utf8'));
const { minAppVersion } = manifest;
manifest.version = target;
writeFileSync('manifest.json', `${JSON.stringify(manifest, null, 2)}\n`);

const versions = JSON.parse(readFileSync('versions.json', 'utf8'));
versions[target] = minAppVersion;
writeFileSync('versions.json', `${JSON.stringify(versions, null, 2)}\n`);

// The community store reads manifest.json (and versions.json) at the repository root.
writeFileSync('../manifest.json', `${JSON.stringify(manifest, null, 2)}\n`);
writeFileSync('../versions.json', `${JSON.stringify(versions, null, 2)}\n`);
