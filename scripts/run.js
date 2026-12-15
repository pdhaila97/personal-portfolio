#!/usr/bin/env node
/**
 * Wrapper around react-scripts.
 * CRA 3 (webpack 4) relies on MD4 hashing, which modern OpenSSL builds reject.
 * Node 17+ needs --openssl-legacy-provider; older Node doesn't. Detect, then run.
 */
const { spawnSync } = require('child_process');

let legacyNeeded = false;
try {
  require('crypto').createHash('md4');
} catch (e) {
  legacyNeeded = true;
}

const env = { ...process.env };
if (legacyNeeded) {
  env.NODE_OPTIONS = `${env.NODE_OPTIONS || ''} --openssl-legacy-provider`.trim();
}

const cmd = process.platform === 'win32' ? 'react-scripts.cmd' : 'react-scripts';
const result = spawnSync(cmd, process.argv.slice(2), { stdio: 'inherit', env, shell: process.platform === 'win32' });
process.exit(result.status === null ? 1 : result.status);
