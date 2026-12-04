#!/usr/bin/env node
/* eslint-disable @typescript-eslint/no-require-imports */

/**
 * Cross-platform Environment Switcher (macOS / Linux / Windows)
 * Usage: node scripts/switchEnv.js <dev|staging|production>
 *
 * Updates src/env/index.tsx and copies optional Firebase config files if present,
 * without mutating git-tracked Android/iOS native files (use Gradle productFlavors & iOS xcconfig).
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const rawEnv = (process.argv[2] || 'dev').toLowerCase();

const ENV_MAP = {
  dev: { file: 'dev.txt', firebaseDir: 'development' },
  development: { file: 'dev.txt', firebaseDir: 'development' },
  staging: { file: 'staging.txt', firebaseDir: 'development' },
  prod: { file: 'production.txt', firebaseDir: 'production' },
  production: { file: 'production.txt', firebaseDir: 'production' },
};

const target = ENV_MAP[rawEnv];
if (!target) {
  console.error(`Invalid environment "${rawEnv}". Use: dev | staging | production`);
  process.exit(1);
}

const sourceEnvFile = path.join(ROOT, 'src', 'env', 'scripts', 'environments', target.file);
const destEnvFile = path.join(ROOT, 'src', 'env', 'index.tsx');

if (!fs.existsSync(sourceEnvFile)) {
  console.error(`Missing environment template: ${sourceEnvFile}`);
  process.exit(1);
}

fs.copyFileSync(sourceEnvFile, destEnvFile);
console.log(`Switched JS env -> ${rawEnv} (${path.relative(ROOT, destEnvFile)})`);

// Copy Firebase config if real (gitignored) files exist in src/env/config/<env>/
const firebaseCopies = [
  {
    src: path.join(ROOT, 'src', 'env', 'config', target.firebaseDir, 'google-services.json'),
    dest: path.join(ROOT, 'android', 'app', 'google-services.json'),
  },
  {
    src: path.join(ROOT, 'src', 'env', 'config', target.firebaseDir, 'GoogleService-Info.plist'),
    dest: path.join(ROOT, 'ios', 'GoogleService-Info.plist'),
  },
];

for (const { src, dest } of firebaseCopies) {
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, dest);
    console.log(`Synced Firebase config -> ${path.relative(ROOT, dest)}`);
  }
}
