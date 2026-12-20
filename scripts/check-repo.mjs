import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'coverage', 'tmp']);
const TEXT_EXTS = new Set(['.md', '.json', '.yml', '.yaml', '.mjs', '.js', '.svg', '.txt']);
const TYPOGRAPHY_EXTS = new Set(['.md', '.json', '.svg']);
const PLACEHOLDER_USERS = new Set([
  'you',
  'user',
  'username',
  'name',
  'runner',
  'runneradmin',
  'ubuntu',
  'example',
  'your-user',
  'me',
  'alice',
  'bob',
  'dev',
]);

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walk(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

function rel(filePath) {
  return path.relative(ROOT, filePath).split(path.sep).join('/');
}

function readJson(relPath) {
  const full = path.join(ROOT, relPath);
  if (!fs.existsSync(full)) {
    errors.push(`Missing JSON manifest: ${relPath}`);
    return null;
  }
  try {
    return JSON.parse(fs.readFileSync(full, 'utf8'));
  } catch (err) {
    errors.push(`Invalid JSON in ${relPath}: ${err.message}`);
    return null;
  }
}

function checkPathExists(baseDir, target, sourceRel, label) {
  const resolved = path.resolve(baseDir, target);
  if (!fs.existsSync(resolved)) {
    errors.push(`${sourceRel}: ${label} path does not exist: ${target}`);
  }
}

function normalizeRepoUrl(url) {
  if (typeof url !== 'string') return '';
  return url.trim().replace(/\/+$/, '').replace(/\.git$/, '');
}

function checkManifests() {
  const pkg = readJson('package.json');
  const rootPlugin = readJson('plugin.json');
  const claudePlugin = readJson('.claude-plugin/plugin.json');
  const claudeMarket = readJson('.claude-plugin/marketplace.json');
  const agentsMarket = readJson('.agents/plugins/marketplace.json');
  const codexPlugin = readJson('.codex-plugin/plugin.json');
  const cursorPlugin = readJson('.cursor-plugin/plugin.json');
  const cursorMarket = readJson('.cursor-plugin/marketplace.json');

  if (pkg && (!pkg.name || !pkg.version || !pkg.scripts?.check)) {
    errors.push('package.json: missing name, version, or scripts.check');
  }

  if (rootPlugin) {
    if (!rootPlugin.name || !rootPlugin.version || !rootPlugin.description) {
      errors.push('plugin.json: missing required name, version, or description');
    }
  }

  if (claudePlugin) {
    if (!claudePlugin.name || !claudePlugin.version || !claudePlugin.description) {
      errors.push('.claude-plugin/plugin.json: missing name, version, or description');
    }
    if (!Array.isArray(claudePlugin.skills) || claudePlugin.skills.length === 0) {
      errors.push('.claude-plugin/plugin.json: "skills" must be a non-empty array');
    } else {
      for (const s of claudePlugin.skills) {
        checkPathExists(ROOT, s, '.claude-plugin/plugin.json', 'skills');
      }
    }
  }

  if (claudeMarket) {
    if (!claudeMarket.name || !Array.isArray(claudeMarket.plugins) || claudeMarket.plugins.length === 0) {
      errors.push('.claude-plugin/marketplace.json: missing name or plugins array');
    } else {
      for (const p of claudeMarket.plugins) {
        if (typeof p?.source === 'string') {
          checkPathExists(ROOT, p.source, '.claude-plugin/marketplace.json', 'plugin source');
        }
      }
    }
  }

  if (agentsMarket) {
    if (!agentsMarket.name || !Array.isArray(agentsMarket.plugins) || agentsMarket.plugins.length === 0) {
      errors.push('.agents/plugins/marketplace.json: missing name or plugins array');
    } else {
      for (const p of agentsMarket.plugins) {
        if (typeof p?.source?.path === 'string') {
          checkPathExists(ROOT, p.source.path, '.agents/plugins/marketplace.json', 'plugin source');
        }
      }
    }
  }

  if (codexPlugin) {
    if (!codexPlugin.name || !codexPlugin.version || !codexPlugin.description) {
      errors.push('.codex-plugin/plugin.json: missing name, version, or description');
    }
    if (typeof codexPlugin.skills !== 'string') {
      errors.push('.codex-plugin/plugin.json: "skills" must be a string path');
    } else {
      checkPathExists(ROOT, codexPlugin.skills, '.codex-plugin/plugin.json', 'skills');
    }
    for (const key of ['composerIcon', 'logo']) {
      const val = codexPlugin.interface?.[key];
      if (typeof val === 'string' && val.length > 0) {
        checkPathExists(ROOT, val, '.codex-plugin/plugin.json', `interface.${key}`);
      }
    }
    if (Array.isArray(codexPlugin.interface?.screenshots)) {
      for (const shot of codexPlugin.interface.screenshots) {
        checkPathExists(ROOT, shot, '.codex-plugin/plugin.json', 'interface.screenshots');
      }
    }
  }

  if (cursorPlugin) {
    if (!cursorPlugin.name || !cursorPlugin.version || !cursorPlugin.description) {
      errors.push('.cursor-plugin/plugin.json: missing name, version, or description');
    }
    if (typeof cursorPlugin.skills !== 'string') {
      errors.push('.cursor-plugin/plugin.json: "skills" must be a string path');
    } else {
      checkPathExists(ROOT, cursorPlugin.skills, '.cursor-plugin/plugin.json', 'skills');
    }
    for (const key of ['logo', 'rules']) {
      const val = cursorPlugin[key];
      if (typeof val === 'string' && val.length > 0) {
        checkPathExists(ROOT, val, '.cursor-plugin/plugin.json', key);
      }
    }
    if (typeof cursorPlugin.category === 'string' && cursorPlugin.category !== cursorPlugin.category.toLowerCase()) {
      errors.push('.cursor-plugin/plugin.json: "category" should be lowercase');
    }
  }

  if (cursorMarket) {
    if (!cursorMarket.name || !Array.isArray(cursorMarket.plugins) || cursorMarket.plugins.length === 0) {
      errors.push('.cursor-plugin/marketplace.json: missing name or plugins array');
    } else {
      for (const p of cursorMarket.plugins) {
        if (typeof p?.source === 'string') {
          checkPathExists(ROOT, p.source, '.cursor-plugin/marketplace.json', 'plugin source');
        }
      }
    }
  }

  const versionEntries = [
    ['package.json', pkg?.version],
    ['plugin.json', rootPlugin?.version],
    ['.claude-plugin/plugin.json', claudePlugin?.version],
    ['.claude-plugin/marketplace.json', claudeMarket?.plugins?.[0]?.version],
    ['.codex-plugin/plugin.json', codexPlugin?.version],
    ['.cursor-plugin/plugin.json', cursorPlugin?.version],
  ].filter(([, v]) => typeof v === 'string');

  const expectedVersion = pkg?.version;
  if (expectedVersion) {
    for (const [source, v] of versionEntries) {
      if (v !== expectedVersion) {
        errors.push(`${source}: version "${v}" does not match package.json "${expectedVersion}"`);
      }
    }
  }

  const repoEntries = [
    ['package.json', normalizeRepoUrl(typeof pkg?.repository === 'string' ? pkg.repository : pkg?.repository?.url)],
    ['.claude-plugin/plugin.json', normalizeRepoUrl(claudePlugin?.repository)],
    ['.codex-plugin/plugin.json', normalizeRepoUrl(codexPlugin?.repository)],
    ['.cursor-plugin/plugin.json', normalizeRepoUrl(cursorPlugin?.repository)],
  ];
  const expectedRepo = repoEntries[0][1];
  if (!expectedRepo) {
    errors.push('package.json: missing repository URL');
  } else {
    for (const [source, repoUrl] of repoEntries) {
      if (!repoUrl) {
        errors.push(`${source}: missing repository URL`);
      } else if (repoUrl !== expectedRepo) {
        errors.push(`${source}: repository "${repoUrl}" does not match package.json "${expectedRepo}"`);
      }
    }
  }

  for (const [source, raw] of [
    ['plugin.json', rootPlugin?.repository],
    ['.claude-plugin/marketplace.json', claudeMarket?.repository],
    ['.cursor-plugin/marketplace.json', cursorMarket?.repository],
  ]) {
    if (raw) {
      const normalized = normalizeRepoUrl(typeof raw === 'string' ? raw : raw.url);
      if (expectedRepo && normalized !== expectedRepo) {
        errors.push(`${source}: repository "${normalized}" does not match package.json "${expectedRepo}"`);
      }
    }
  }
}

function checkSkillFrontmatter() {
  const skillDir = path.join(ROOT, 'skills', 'mandor');
  const skillPath = path.join(skillDir, 'SKILL.md');
  if (!fs.existsSync(skillPath)) {
    errors.push('Missing skills/mandor/SKILL.md');
    return;
  }
  const content = fs.readFileSync(skillPath, 'utf8');
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n/);
  if (!match) {
    errors.push('skills/mandor/SKILL.md: missing valid YAML frontmatter block');
    return;
  }
  const fm = match[1];
  const nameMatch = fm.match(/^name:\s*([^\r\n]+)/m);
  const descMatch = fm.match(/^description:\s*([\s\S]*?)(?=^[a-zA-Z_][\w-]*:|(?![\s\S]))/m);
  const dirName = path.basename(skillDir);
  if (!nameMatch || nameMatch[1].trim() !== dirName) {
    errors.push(`skills/mandor/SKILL.md: frontmatter "name" must equal "${dirName}"`);
  }
  const descVal = descMatch ? descMatch[1].replace(/^[>|]-?\s*/, '').trim() : '';
  if (!descVal) {
    errors.push('skills/mandor/SKILL.md: frontmatter "description" must be non-empty');
  }
}

function stripNonProseMarkdown(md) {
  return md
    .replace(/```[\s\S]*?```/g, '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/`[^`\r\n]*`/g, '');
}

function extractMarkdownLinks(text) {
  const targets = [];
  let i = 0;
  while (i < text.length) {
    const start = text.indexOf('](', i);
    if (start === -1) break;
    let j = start + 2;
    let depth = 1;
    while (j < text.length && depth > 0) {
      const ch = text[j];
      if (ch === '\\') {
        j += 2;
        continue;
      }
      if (ch === '(') depth += 1;
      else if (ch === ')') depth -= 1;
      if (depth > 0) j += 1;
    }
    if (depth === 0) {
      targets.push(text.slice(start + 2, j));
      i = j + 1;
    } else {
      break;
    }
  }
  return targets;
}

function checkMarkdownLinks(files) {
  for (const full of files) {
    if (path.extname(full) !== '.md') continue;
    const content = stripNonProseMarkdown(fs.readFileSync(full, 'utf8'));
    const dir = path.dirname(full);
    for (const rawTarget of extractMarkdownLinks(content)) {
      let raw = rawTarget.trim();
      if (raw.startsWith('<') && raw.endsWith('>')) {
        raw = raw.slice(1, -1).trim();
      }
      const spaceIdx = raw.search(/\s+(?=["'])/);
      if (spaceIdx > 0) raw = raw.slice(0, spaceIdx);
      if (
        !raw ||
        raw.startsWith('#') ||
        raw.startsWith('mailto:') ||
        raw.startsWith('http://') ||
        raw.startsWith('https://')
      ) {
        continue;
      }
      const cleanPath = decodeURIComponent(raw.split('#')[0].split('?')[0]);
      if (!cleanPath) continue;
      checkPathExists(dir, cleanPath, rel(full), 'markdown link');
    }
  }
}

function checkTypography(files) {
  const emDash = String.fromCharCode(0x2014);
  const enDash = String.fromCharCode(0x2013);
  for (const full of files) {
    if (!TYPOGRAPHY_EXTS.has(path.extname(full))) continue;
    const content = fs.readFileSync(full, 'utf8');
    if (content.includes(emDash)) {
      errors.push(`${rel(full)}: contains forbidden em-dash (U+2014)`);
    }
    if (content.includes(enDash)) {
      errors.push(`${rel(full)}: contains forbidden en-dash (U+2013)`);
    }
  }
}

function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function loadOptionalDenylist() {
  const explicit = process.env.PRIVATE_DENYLIST_PATH;
  const fallback = path.join(ROOT, '.private-denylist');
  const filePath = explicit || (fs.existsSync(fallback) ? fallback : null);
  if (!filePath) return { patterns: [], source: null };
  if (!fs.existsSync(filePath)) {
    errors.push(`PRIVATE_DENYLIST_PATH does not exist: ${filePath}`);
    return { patterns: [], source: null };
  }
  const lines = fs
    .readFileSync(filePath, 'utf8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));
  return {
    patterns: lines.map((term) => ({ term, regex: new RegExp(escapeRegex(term), 'i') })),
    source: filePath,
  };
}

function checkHygieneAndDenylist(files) {
  const homePathRe = /\/(?:Users|home)\/([A-Za-z0-9._-]+)\//g;
  const secretPatterns = [
    { label: 'openai-key', regex: /\bsk-(?:proj-|ant-)?[A-Za-z0-9_-]{20,}\b/ },
    { label: 'github-token', regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/ },
    { label: 'github-pat', regex: /\bgithub_pat_[A-Za-z0-9_]{20,}\b/ },
    { label: 'aws-access-key', regex: /\bAKIA[0-9A-Z]{16}\b/ },
    { label: 'slack-token', regex: /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/ },
    { label: 'google-api-key', regex: /\bAIza[0-9A-Za-z_-]{30,}\b/ },
    { label: 'private-key-header', regex: /-----BEGIN (?:RSA |EC |OPENSSH |DSA )?PRIVATE KEY-----/ },
  ];
  const { patterns: denyPatterns, source: denySource } = loadOptionalDenylist();

  for (const full of files) {
    if (!TEXT_EXTS.has(path.extname(full))) continue;
    const relPath = rel(full);
    if (relPath === '.private-denylist') continue;
    const content = fs.readFileSync(full, 'utf8');

    homePathRe.lastIndex = 0;
    let m;
    while ((m = homePathRe.exec(content)) !== null) {
      const userSegment = m[1];
      if (!PLACEHOLDER_USERS.has(userSegment.toLowerCase())) {
        errors.push(`${relPath}: contains personal absolute path (${m[0]})`);
      }
    }

    for (const rule of secretPatterns) {
      if (rule.regex.test(content)) {
        errors.push(`${relPath}: matched possible secret (${rule.label})`);
      }
    }

    for (const item of denyPatterns) {
      if (item.regex.test(content)) {
        errors.push(`${relPath}: matched external denylist entry`);
      }
    }
  }

  return denySource;
}

function tokenizeXmlTags(content) {
  const tags = [];
  let i = 0;
  while (i < content.length) {
    const open = content.indexOf('<', i);
    if (open === -1) break;
    if (content.startsWith('<!--', open)) {
      const end = content.indexOf('-->', open + 4);
      i = end === -1 ? content.length : end + 3;
      continue;
    }
    if (content.startsWith('<?', open) || content.startsWith('<!', open)) {
      const end = content.indexOf('>', open + 2);
      i = end === -1 ? content.length : end + 1;
      continue;
    }
    let j = open + 1;
    let quote = null;
    while (j < content.length) {
      const ch = content[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        break;
      }
      j += 1;
    }
    if (j >= content.length) {
      return { tags, error: 'unterminated tag "<"' };
    }
    tags.push(content.slice(open, j + 1));
    i = j + 1;
  }
  return { tags, error: null };
}

function checkSvgs(files) {
  const unescapedAmpRe = /&(?!(?:amp|lt|gt|quot|apos|#\d+|#x[0-9a-fA-F]+);)/;
  const idAttrRe = /\bid\s*=\s*(?:"([^"]+)"|'([^']+)')/g;

  for (const full of files) {
    if (path.extname(full) !== '.svg') continue;
    const relPath = rel(full);
    const content = fs.readFileSync(full, 'utf8');

    if (unescapedAmpRe.test(content)) {
      errors.push(`${relPath}: contains unescaped "&" character`);
    }

    const { tags, error } = tokenizeXmlTags(content);
    if (error) {
      errors.push(`${relPath}: ${error}`);
      continue;
    }

    const svgOpen = tags.find((t) => /^<svg(?:\s|>|\/)/.test(t));
    if (!svgOpen) {
      errors.push(`${relPath}: missing <svg> root element`);
    } else if (!/\bviewBox\s*=\s*(?:"[^"]+"|'[^']+')/.test(svgOpen)) {
      errors.push(`${relPath}: <svg> root element is missing viewBox attribute`);
    }

    const seenIds = new Set();
    const stack = [];
    for (const token of tags) {
      const isClose = token.startsWith('</');
      const isSelfClose = token.endsWith('/>');
      const nameMatch = token.match(/^<\/?([a-zA-Z][\w:-]*)/);
      if (!nameMatch) continue;
      const tag = nameMatch[1];

      if (!isClose) {
        idAttrRe.lastIndex = 0;
        let idMatch;
        while ((idMatch = idAttrRe.exec(token)) !== null) {
          const idVal = idMatch[1] ?? idMatch[2];
          if (seenIds.has(idVal)) {
            errors.push(`${relPath}: duplicate SVG id "${idVal}"`);
          } else {
            seenIds.add(idVal);
          }
        }
      }

      if (isSelfClose) continue;
      if (isClose) {
        const top = stack.pop();
        if (top !== tag) {
          errors.push(`${relPath}: mismatched SVG closing tag </${tag}> (expected </${top ?? 'none'}>)`);
          break;
        }
      } else {
        stack.push(tag);
      }
    }
    if (stack.length > 0) {
      errors.push(`${relPath}: unclosed SVG tag(s): ${stack.join(', ')}`);
    }
  }
}

const allFiles = walk(ROOT);
checkManifests();
checkSkillFrontmatter();
checkMarkdownLinks(allFiles);
checkTypography(allFiles);
const denySource = checkHygieneAndDenylist(allFiles);
checkSvgs(allFiles);

if (errors.length > 0) {
  console.error(`FAIL (${errors.length} issue${errors.length === 1 ? '' : 's'}):`);
  for (const err of errors) {
    console.error(`- ${err}`);
  }
  process.exit(1);
}

const denyNote = denySource ? `; external denylist loaded` : `; no external denylist configured`;
console.log(`PASS: checked ${allFiles.length} files (manifests, version/repo sync, frontmatter, links, typography, hygiene, SVGs${denyNote}).`);
