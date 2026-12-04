import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function walkSourceFiles(dir, files = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === '__tests__') {
        continue;
      }
      walkSourceFiles(full, files);
    } else if (/\.(ts|tsx|mjs)$/.test(entry.name)) {
      files.push(full);
    }
  }
  return files;
}

const sourceDirs = [
  path.join(root, 'shared/src'),
  path.join(root, 'server/src'),
  path.join(root, 'client/src'),
];

const issues = [];

for (const dir of sourceDirs) {
  for (const file of walkSourceFiles(dir)) {
    const rel = path.relative(root, file);
    const content = fs.readFileSync(file, 'utf8');

    // Guard against unsafe dynamic code execution or raw HTML injection in app code
    if (content.includes('dangerouslySetInnerHTML')) {
      issues.push(`${rel}: forbidden dangerouslySetInnerHTML usage`);
    }
    if (/\beval\s*\(/.test(content) || /\bnew Function\s*\(/.test(content)) {
      issues.push(`${rel}: forbidden dynamic code execution`);
    }

    // Disallow leftover debug console.log in frontend client source
    if (rel.startsWith('client/src/') && /\bconsole\.(log|debug)\s*\(/.test(content)) {
      issues.push(`${rel}: leftover debug console statement`);
    }

    // Check accessible alt attributes on images
    if (rel.endsWith('.tsx') && /<img\b(?![^>]*\balt=)/.test(content)) {
      issues.push(`${rel}: <img> element missing alt attribute`);
    }

    // Enforce server-only secret separation in client code
    if (rel.startsWith('client/src/') && content.includes('GEMINI_API_KEY')) {
      issues.push(`${rel}: server-only GEMINI_API_KEY referenced in client source`);
    }
  }
}

if (issues.length > 0) {
  console.error('Lint hygiene check FAILED:\n' + issues.map((i) => ` - ${i}`).join('\n'));
  process.exit(1);
}

// Run strict workspace typecheck (with noUnusedLocals, noUnusedParameters, noImplicitReturns)
execSync('npm run typecheck', { cwd: root, stdio: 'inherit' });

console.log('CareerPilot AI static lint & strict TypeScript check PASSED.');
