import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, it, expect } from 'vitest';
import {
  derivePackageName,
  downloadArchive,
  fetchCurriculum,
  inspectAndExtractArchive,
  validateEntryPath,
} from '../scripts/fetch-curriculum.mjs';

function makeResponse(body: Uint8Array | string, init: ResponseInit = {}) {
  const bytes = typeof body === 'string' ? Buffer.from(body) : body;
  return new Response(bytes as BodyInit, init);
}

describe('fetch-curriculum security', () => {
  it('derives valid package names and rejects unsafe ones', () => {
    expect(
      derivePackageName('https://github.com/org/repo/releases/download/v1/maths-nesy-v1.0.0.zip')
    ).toEqual({ file: 'maths-nesy-v1.0.0.zip', pkg: 'maths-nesy' });
    expect(() => derivePackageName('https://example.com/..zip')).toThrow(/Invalid curriculum/);
    expect(() => derivePackageName('https://example.com/-v1.0.0.zip')).toThrow(
      /Invalid curriculum/
    );
  });

  it('rejects path traversal and absolute archive entry paths', () => {
    expect(() => validateEntryPath('program.yaml')).not.toThrow();
    expect(() => validateEntryPath('./courses/math.yaml')).not.toThrow();
    expect(() => validateEntryPath('/etc/passwd')).toThrow(/Rejected unsafe/);
    expect(() => validateEntryPath('../escape.txt')).toThrow(/Rejected unsafe/);
    expect(() => validateEntryPath('courses/../../escape.txt')).toThrow(/Rejected unsafe/);
    expect(() => validateEntryPath('courses\\evil.yaml')).toThrow(/Rejected unsafe/);
  });

  it('refuses to send CURRICULUM_TOKEN over http:// or on cross-host redirects', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'curricle-dl-'));
    try {
      const dest = path.join(tmpDir, 'out.zip');

      await expect(
        downloadArchive({
          url: 'http://example.com/pkg-v1.0.0.zip',
          token: 'ghp_secret',
          destPath: dest,
          fetchImpl: async () => makeResponse('ok'),
        })
      ).rejects.toThrow(/insecure HTTP/);

      await expect(
        downloadArchive({
          url: 'file:///etc/passwd',
          token: undefined,
          destPath: dest,
          fetchImpl: async () => makeResponse('ok'),
        })
      ).rejects.toThrow(/Unsupported CURRICULUM_URL protocol/);

      // Redirect from github.com -> objects.githubusercontent.com must strip Authorization
      const seenHeaders: Array<{ url: string; auth: string | undefined }> = [];
      const mockFetch: typeof fetch = async (input, init) => {
        const url = String(input);
        const headers = (init?.headers ?? {}) as Record<string, string>;
        seenHeaders.push({ url, auth: headers.Authorization });
        if (url.startsWith('https://github.com/')) {
          return new Response(null, {
            status: 302,
            headers: { location: 'https://objects.githubusercontent.com/signed-asset' },
          });
        }
        return makeResponse('archive-bytes', { status: 200 });
      };

      await downloadArchive({
        url: 'https://github.com/org/repo/releases/download/v1/pkg-v1.0.0.zip',
        token: 'ghp_secret',
        destPath: dest,
        fetchImpl: mockFetch,
      });

      expect(seenHeaders).toEqual([
        {
          url: 'https://github.com/org/repo/releases/download/v1/pkg-v1.0.0.zip',
          auth: 'Bearer ghp_secret',
        },
        {
          url: 'https://objects.githubusercontent.com/signed-asset',
          auth: undefined,
        },
      ]);

      // HTTPS -> HTTP downgrade redirect must be blocked
      const downgradeFetch = async () =>
        new Response(null, {
          status: 302,
          headers: { location: 'http://objects.githubusercontent.com/signed-asset' },
        });

      await expect(
        downloadArchive({
          url: 'https://github.com/org/repo/releases/download/v1/pkg-v1.0.0.zip',
          token: 'ghp_secret',
          destPath: dest,
          fetchImpl: downgradeFetch,
        })
      ).rejects.toThrow(/downgrade/);

      // Oversized archive must be rejected
      await expect(
        downloadArchive({
          url: 'https://example.com/pkg-v1.0.0.zip',
          token: undefined,
          destPath: dest,
          maxBytes: 4,
          fetchImpl: async () => makeResponse('123456789'),
        })
      ).rejects.toThrow(/maximum allowed size/);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('validates zip and tar.gz archives and rejects symlinks, traversal, and missing program.yaml', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'curricle-arc-'));
    try {
      const goodSrc = path.join(tmpDir, 'good');
      fs.mkdirSync(path.join(goodSrc, 'courses'), { recursive: true });
      fs.writeFileSync(path.join(goodSrc, 'program.yaml'), 'program: {}');
      fs.writeFileSync(path.join(goodSrc, 'courses/c1.yaml'), 'id: c1');

      const goodZip = path.join(tmpDir, 'good-v1.0.0.zip');
      const goodTar = path.join(tmpDir, 'good-v1.0.0.tar.gz');
      execFileSync('zip', ['-q', goodZip, '-r', '.'], { cwd: goodSrc });
      execFileSync('tar', ['-czf', goodTar, '.'], { cwd: goodSrc });

      // Valid zip + tar extraction via fetchCurriculum with read-only parent dir
      const roParent = path.join(tmpDir, 'ro-parent');
      const remoteDir = path.join(roParent, 'remote-curriculum');
      fs.mkdirSync(path.join(remoteDir, 'old-pkg'), { recursive: true });
      fs.writeFileSync(path.join(remoteDir, 'old-pkg/program.yaml'), 'old');
      fs.chmodSync(roParent, 0o555);

      try {
        const zipBytes = fs.readFileSync(goodZip);
        const res = await fetchCurriculum(
          {
            CURRICULUM_URL: 'https://example.com/good-v1.0.0.zip',
            CURRICULUM_REMOTE_DIR: remoteDir,
          },
          async () => makeResponse(zipBytes)
        );
        expect(res).toEqual({ pkg: 'good', target: path.join(remoteDir, 'good') });
        expect(fs.existsSync(path.join(remoteDir, 'old-pkg'))).toBe(false);
        expect(fs.existsSync(path.join(remoteDir, 'good/program.yaml'))).toBe(true);

        const tarBytes = fs.readFileSync(goodTar);
        const tarRes = await fetchCurriculum(
          {
            CURRICULUM_URL: 'https://example.com/good-v1.0.0.tar.gz',
            CURRICULUM_REMOTE_DIR: remoteDir,
          },
          async () => makeResponse(tarBytes)
        );
        expect(tarRes).toEqual({ pkg: 'good', target: path.join(remoteDir, 'good') });
      } finally {
        fs.chmodSync(roParent, 0o755);
      }

      // Symlink zip & tar must be rejected
      const symSrc = path.join(tmpDir, 'sym');
      fs.mkdirSync(symSrc);
      fs.writeFileSync(path.join(symSrc, 'program.yaml'), 'program: {}');
      fs.symlinkSync('/etc/passwd', path.join(symSrc, 'evil'));

      const symZip = path.join(tmpDir, 'sym-v1.0.0.zip');
      const symTar = path.join(tmpDir, 'sym-v1.0.0.tar.gz');
      execFileSync('zip', ['-q', '--symlinks', symZip, '-r', '.'], { cwd: symSrc });
      execFileSync('tar', ['-czf', symTar, '.'], { cwd: symSrc });

      expect(() =>
        inspectAndExtractArchive(symZip, 'sym-v1.0.0.zip', path.join(tmpDir, 'stage-sym-zip'))
      ).toThrow(/symbolic links/);

      expect(() =>
        inspectAndExtractArchive(symTar, 'sym-v1.0.0.tar.gz', path.join(tmpDir, 'stage-sym-tar'))
      ).toThrow(/non-regular files or links/);

      // Missing program.yaml must be rejected
      const noProgSrc = path.join(tmpDir, 'noprog');
      fs.mkdirSync(noProgSrc);
      fs.writeFileSync(path.join(noProgSrc, 'README.md'), 'hi');
      const noProgZip = path.join(tmpDir, 'noprog-v1.0.0.zip');
      execFileSync('zip', ['-q', noProgZip, '-r', '.'], { cwd: noProgSrc });

      expect(() =>
        inspectAndExtractArchive(noProgZip, 'noprog-v1.0.0.zip', path.join(tmpDir, 'stage-noprog'))
      ).toThrow(/program\.yaml not found/);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
