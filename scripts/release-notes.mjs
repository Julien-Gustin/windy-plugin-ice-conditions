#!/usr/bin/env node
/**
 * Keeps the "latest published version" visible on GitHub, run by scripts/publish.sh after each upload:
 *   - the block between <!-- latest:start --> and <!-- latest:end --> in README.md and README.fr.md
 *     (version, date, install URL);
 *   - CHANGELOG.md, rebuilt from git history: one section per "chore: release X" commit,  listing the
 *     feat / fix / perf / docs commits made since the previous release.
 *
 *   node scripts/release-notes.mjs <version> <installUrl>   after a publish (the release commit may not exist yet)
 *   node scripts/release-notes.mjs                          rebuild CHANGELOG.md only
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';

const [version, url] = process.argv.slice(2);
const today = new Date().toISOString().slice(0, 10);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });

// ── README blocks ──
const blocks = {
    'README.md': `**Latest published version: ${version}** (${today})\n\nInstall URL, to paste in Windy (see [Install](#install)):\n\n\`\`\`\n${url}\n\`\`\`\n\nWhat changed: [CHANGELOG.md](CHANGELOG.md).`,
    'README.fr.md': `**Dernière version publiée : ${version}** (${today})\n\nAdresse d’installation, à coller dans Windy (voir [Installer](#installer)) :\n\n\`\`\`\n${url}\n\`\`\`\n\nNouveautés : [CHANGELOG.md](CHANGELOG.md) (en anglais).`,
};
if (version && url) {
    for (const [file, body] of Object.entries(blocks)) {
        const text = readFileSync(file, 'utf8');
        const re = /<!-- latest:start -->[\s\S]*?<!-- latest:end -->/;
        if (!re.test(text)) throw new Error(`${file}: <!-- latest:start --> … <!-- latest:end --> block missing`);
        writeFileSync(file, text.replace(re, `<!-- latest:start -->\n${body}\n<!-- latest:end -->`));
    }
}

// ── CHANGELOG.md from git history ──
const log = git('log', '--reverse', '--format=%H%x09%cs%x09%s')
    .trim()
    .split('\n')
    .map(line => {
        const [hash, date, subject] = line.split('\t');
        return { hash, date, subject };
    });
const releases = [];
let pending = [];
const keep = s => /^(feat|fix|perf|docs)(\(.+?\))?!?:/.test(s);
const pretty = s =>
    s.replace(/^(feat|fix|perf|docs)(?:\((.+?)\))?!?:\s*/, (_, type, scope) => {
        const label = { feat: 'New', fix: 'Fix', perf: 'Faster', docs: 'Docs' }[type];
        return scope ? `${label} (${scope}): ` : `${label}: `;
    });
for (const c of log) {
    const m = c.subject.match(/^chore: release (\d+\.\d+\.\d+)$/);
    if (m) {
        releases.push({ version: m[1], date: c.date, changes: pending });
        pending = [];
    } else if (keep(c.subject)) pending.push(pretty(c.subject));
}
// After a publish, the release commit is made just after this script runs.
if (version && !releases.some(r => r.version === version)) releases.push({ version, date: today, changes: pending });

const sections = releases
    .reverse()
    .map(r => `## ${r.version} (${r.date})\n\n${r.changes.length ? r.changes.map(c => `- ${c}`).join('\n') : '- Maintenance'}`);
writeFileSync(
    'CHANGELOG.md',
    `# Changelog\n\nEvery version published to Windy, newest first. Generated from the commit messages by \`scripts/release-notes.mjs\`; install a version with \`https://windy-plugins.com/17214180/windy-plugin-ice-conditions/<version>/plugin.min.js\`.\n\n${sections.join('\n\n')}\n`,
);
console.log(`✓ Release notes updated${version ? ` for ${version}` : ''}`);
