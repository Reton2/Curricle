import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DEFAULT_MAX_BYTES = 50 * 1024 * 1024; // 50 MiB
const MAX_REDIRECTS = 10;
const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);
const SAFE_PKG_RE = /^[A-Za-z0-9][A-Za-z0-9._-]*$/;

export function derivePackageName(rawUrl) {
  const parsed = new URL(rawUrl);
  const file = path.posix.basename(parsed.pathname);
  const pkg = file.replace(/\.(tar\.gz|tgz|zip)$/, '').replace(/-v?[0-9]+\.[0-9]+\.[0-9]+.*$/, '');
  if (!file || !SAFE_PKG_RE.test(pkg)) {
    throw new Error(`Invalid curriculum package name derived from URL: ${file || rawUrl}`);
  }
  return { file, pkg };
}

export function validateEntryPath(entry) {
  if (!entry) return;
  if (entry.startsWith('/') || entry.includes('\\')) {
    throw new Error(`Rejected unsafe archive entry path: ${entry}`);
  }
  const segments = entry.split('/');
  if (segments.includes('..')) {
    throw new Error(`Rejected unsafe archive entry path: ${entry}`);
  }
}

export async function downloadArchive({
  url,
  token,
  destPath,
  maxBytes = DEFAULT_MAX_BYTES,
  fetchImpl = fetch,
}) {
  const initialUrl = new URL(url);
  if (initialUrl.protocol !== 'https:' && initialUrl.protocol !== 'http:') {
    throw new Error('Unsupported CURRICULUM_URL protocol (must be http:// or https://).');
  }
  if (token && initialUrl.protocol !== 'https:') {
    throw new Error('Refusing to send CURRICULUM_TOKEN over insecure HTTP URL.');
  }
  if (token && /[\r\n]/.test(token)) {
    throw new Error('Invalid CURRICULUM_TOKEN: must not contain newlines.');
  }

  let currentUrl = initialUrl;
  let response;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const headers = {};
    // Only attach token to the original HTTPS origin; strip on cross-host redirects.
    if (token && currentUrl.origin === initialUrl.origin && currentUrl.protocol === 'https:') {
      headers.Authorization = `Bearer ${token}`;
    }

    response = await fetchImpl(currentUrl.href, {
      method: 'GET',
      headers,
      redirect: 'manual',
    });

    if (REDIRECT_STATUSES.has(response.status)) {
      const location = response.headers.get('location');
      if (!location) {
        throw new Error(`Redirect response (${response.status}) missing Location header.`);
      }
      const nextUrl = new URL(location, currentUrl);
      if (nextUrl.protocol !== 'https:' && nextUrl.protocol !== 'http:') {
        throw new Error(`Blocked redirect to unsupported protocol: ${nextUrl.protocol}`);
      }
      if (currentUrl.protocol === 'https:' && nextUrl.protocol !== 'https:') {
        throw new Error('Blocked insecure redirect downgrade from HTTPS to HTTP.');
      }
      // Drain/cancel body before following redirect
      await response.body?.cancel();
      currentUrl = nextUrl;
      continue;
    }

    break;
  }

  if (!response || REDIRECT_STATUSES.has(response.status)) {
    throw new Error(`Too many redirects (max ${MAX_REDIRECTS}).`);
  }
  if (!response.ok) {
    throw new Error(`Failed to fetch curriculum archive: HTTP ${response.status}`);
  }

  const contentLength = Number(response.headers.get('content-length') ?? 0);
  if (Number.isFinite(contentLength) && contentLength > maxBytes) {
    await response.body?.cancel();
    throw new Error(`Archive exceeds maximum allowed size (${maxBytes} bytes).`);
  }

  const fd = fs.openSync(destPath, 'w');
  let totalBytes = 0;

  try {
    if (response.body) {
      for await (const chunk of response.body) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        totalBytes += buf.length;
        if (totalBytes > maxBytes) {
          throw new Error(`Downloaded archive exceeds maximum allowed size (${maxBytes} bytes).`);
        }
        fs.writeSync(fd, buf);
      }
    }
  } catch (err) {
    fs.closeSync(fd);
    fs.rmSync(destPath, { force: true });
    throw err;
  }
  fs.closeSync(fd);
}

function assertOnlyFilesAndDirs(dir) {
  for (const entry of fs.readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    const stat = fs.lstatSync(fullPath);
    if (stat.isDirectory()) {
      assertOnlyFilesAndDirs(fullPath);
    } else if (!stat.isFile()) {
      throw new Error(`Rejected archive containing symlink or special file: ${fullPath}`);
    }
  }
}

export function inspectAndExtractArchive(archivePath, fileName, stageDir) {
  fs.mkdirSync(stageDir, { recursive: true });

  if (fileName.endsWith('.zip')) {
    const info = execFileSync('unzip', ['-Z', archivePath], { encoding: 'utf8' });
    if (info.split('\n').some((line) => line.startsWith('l'))) {
      throw new Error('Rejected zip archive containing symbolic links.');
    }
    const entries = execFileSync('unzip', ['-Z1', archivePath], { encoding: 'utf8' });
    for (const line of entries.split('\n')) {
      validateEntryPath(line.trim());
    }
    execFileSync('unzip', ['-q', archivePath, '-d', stageDir]);
  } else if (fileName.endsWith('.tar.gz') || fileName.endsWith('.tgz')) {
    const info = execFileSync('tar', ['-tvzf', archivePath], { encoding: 'utf8' });
    for (const line of info.split('\n')) {
      if (!line) continue;
      if (!line.startsWith('-') && !line.startsWith('d')) {
        throw new Error('Rejected tar archive containing non-regular files or links.');
      }
    }
    const entries = execFileSync('tar', ['-tzf', archivePath], { encoding: 'utf8' });
    for (const line of entries.split('\n')) {
      validateEntryPath(line.trim());
    }
    execFileSync('tar', ['-xzf', archivePath, '-C', stageDir]);
  } else {
    throw new Error(`Unsupported archive: ${fileName}`);
  }

  assertOnlyFilesAndDirs(stageDir);

  if (!fs.existsSync(path.join(stageDir, 'program.yaml'))) {
    throw new Error('Invalid curriculum archive: program.yaml not found at archive root.');
  }
}

function moveDir(src, dest) {
  try {
    fs.renameSync(src, dest);
  } catch (err) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'EXDEV') {
      fs.cpSync(src, dest, { recursive: true });
      fs.rmSync(src, { recursive: true, force: true });
      return;
    }
    throw err;
  }
}

export async function fetchCurriculum(env = process.env, fetchImpl = fetch) {
  const url = env.CURRICULUM_URL?.trim();
  if (!url) return null;

  const remoteDir = path.resolve(env.CURRICULUM_REMOTE_DIR || './data/remote-curriculum');
  const maxBytes = Number(env.CURRICULUM_MAX_BYTES || DEFAULT_MAX_BYTES);
  const token = env.CURRICULUM_TOKEN || undefined;

  const { file, pkg } = derivePackageName(url);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'curricle-fetch-'));

  try {
    const archivePath = path.join(tmpDir, file);
    const stageDir = path.join(tmpDir, 'stage');

    await downloadArchive({ url, token, destPath: archivePath, maxBytes, fetchImpl });
    inspectAndExtractArchive(archivePath, file, stageDir);

    // Clear only the contents of remoteDir so we don't need write permission on its parent (e.g. /data)
    fs.mkdirSync(remoteDir, { recursive: true });
    for (const entry of fs.readdirSync(remoteDir)) {
      fs.rmSync(path.join(remoteDir, entry), { recursive: true, force: true });
    }

    const target = path.join(remoteDir, pkg);
    moveDir(stageDir, target);
    return { pkg, target };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await fetchCurriculum();
  if (result) {
    console.log(`Loaded ${result.pkg} into ${result.target}.`);
  }
}
