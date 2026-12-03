import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function assertFile(relPath) {
  const full = path.join(root, relPath);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required production file: ${relPath}`);
  }
  return full;
}

const requiredFiles = [
  'Dockerfile',
  '.dockerignore',
  '.env.example',
  '.gitignore',
  '.node-version',
  'render.yaml',
  'firebase.json',
  'firestore.rules',
  'firestore.indexes.json',
  'shared/dist/index.js',
  'shared/dist/utils.js',
  'server/dist/index.js',
  'client/dist/index.html',
  'client/dist/_redirects',
  'client/dist/_headers',
  'docs/DEPLOYMENT.md',
  'docs/FREE_HOSTING_DEPLOYMENT.md',
  'docs/SECURITY.md',
  'docs/ARCHITECTURE.md',
  'README.md',
];

for (const rel of requiredFiles) {
  assertFile(rel);
}

// Validate JSON manifests
for (const jsonRel of ['firebase.json', 'firestore.indexes.json']) {
  JSON.parse(fs.readFileSync(assertFile(jsonRel), 'utf8'));
}

// Validate firestore.rules contains default-deny fallback and uid immutability
const rules = fs.readFileSync(assertFile('firestore.rules'), 'utf8');
if (!rules.includes('allow read, write: if false;') || !rules.includes('uidUnchanged()')) {
  throw new Error('firestore.rules is missing default deny or uid immutability checks.');
}

// Scan built client assets for accidental server secret markers
const clientDist = path.join(root, 'client/dist');
const forbiddenPatterns = [
  'GEMINI_API_KEY',
  'FIREBASE_SERVICE_ACCOUNT_JSON',
  'GOOGLE_APPLICATION_CREDENTIALS',
  'BEGIN PRIVATE KEY',
];

function walkFiles(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkFiles(full));
    } else if (/\.(js|css|html|json)$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

for (const file of walkFiles(clientDist)) {
  const text = fs.readFileSync(file, 'utf8');
  for (const pat of forbiddenPatterns) {
    if (text.includes(pat)) {
      throw new Error(`Secret marker "${pat}" detected in built client bundle: ${path.relative(root, file)}`);
    }
  }
}

// Check .dockerignore excludes sensitive artifacts
const dockerIgnore = fs.readFileSync(assertFile('.dockerignore'), 'utf8');
for (const requiredIgnore of ['.env', '*.pem', '*.key', '*-firebase-adminsdk-*.json']) {
  if (!dockerIgnore.includes(requiredIgnore)) {
    throw new Error(`.dockerignore is missing pattern: ${requiredIgnore}`);
  }
}

console.log('CareerPilot AI production readiness check PASSED:', {
  requiredFilesCount: requiredFiles.length,
  clientBundleFilesScanned: walkFiles(clientDist).length,
  secretMarkersFound: 0,
  firestoreRulesValidated: true,
  dockerIgnoreValidated: true,
});
