import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  loadCurriculumFromDir,
  resolveActiveCurriculumDir,
  resolveCurriculumBaseDir,
} from '../src/lib/curriculum';
import { renderInlineMath } from '../src/lib/math';

describe('curricle core', () => {
  it('loads and validates the bundled sample curriculum', () => {
    const loaded = loadCurriculumFromDir(path.resolve('examples/sample-curriculum'));
    expect(loaded.program.id).toBe('demo-foundations');
    expect(loaded.courses.map((c) => c.id)).toEqual(['demo-101', 'demo-201', 'demo-301']);
    expect(loaded.resourceUsage.get('axler_ladr4')?.length).toBe(2);
  });

  it('renders inline KaTeX while safely escaping plain HTML', () => {
    const html = renderInlineMath('Check <script> & $x^2 + 1$');
    expect(html).toContain('&lt;script&gt;');
    expect(html).toContain('katex');
  });

  it('renders display math blocks with $$ delimiters', () => {
    const html = renderInlineMath('Energy: $$E = mc^2$$');
    expect(html).toContain('katex-display');
  });

  it('supports lessons array and validates estimated_hours sum', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'curricle-lessons-'));
    try {
      fs.mkdirSync(path.join(tmpDir, 'courses'));
      fs.copyFileSync(
        path.resolve('examples/sample-curriculum/program.yaml'),
        path.join(tmpDir, 'program.yaml')
      );
      const validCourse = `
id: lesson-101
slug: lesson-101
title: Lesson Split Course
track: core
tier: 1
plan: essential
level: intro
duration_weeks: 1
weekly_hours: 8
total_hours: 8
prerequisites: []
prerequisite_skills: []
motivation: Test lesson array support.
aims: []
learning_outcomes: []
weeks:
  - week: 1
    theme: Proofs
    estimated_hours: 8
    lessons:
      - id: lesson-101-w01-l1
        title: Direct Proofs
        estimated_hours: 2.5
        checkpoint: Prove it.
      - id: lesson-101-w01-l2
        title: Induction
        estimated_hours: 2.5
        checkpoint: Induct it.
      - id: lesson-101-w01-l3
        title: Subspaces
        estimated_hours: 3
        checkpoint: Verify it.
capstone:
  title: Done
  deliverable: Ship it.
`;
      fs.writeFileSync(path.join(tmpDir, 'courses/lesson-101.yaml'), validCourse);
      const loaded = loadCurriculumFromDir(tmpDir);
      expect(loaded.courses[0].weeks[0].objectives.map((l) => l.id)).toEqual([
        'lesson-101-w01-l1',
        'lesson-101-w01-l2',
        'lesson-101-w01-l3',
      ]);

      fs.writeFileSync(
        path.join(tmpDir, 'courses/lesson-101.yaml'),
        validCourse.replace('estimated_hours: 3', 'estimated_hours: 4')
      );
      expect(() => loadCurriculumFromDir(tmpDir)).toThrow(/Lesson hours mismatch/);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('selects CURRICULUM_REMOTE_DIR when CURRICULUM_URL is set and CURRICULUM_DIR otherwise', () => {
    expect(
      resolveCurriculumBaseDir({
        CURRICULUM_DIR: '/data/curriculum',
        CURRICULUM_REMOTE_DIR: '/data/remote-curriculum',
        CURRICULUM_URL: 'https://example.com/maths-v1.0.0.zip',
      })
    ).toBe(path.resolve('/data/remote-curriculum'));

    expect(
      resolveCurriculumBaseDir({
        CURRICULUM_DIR: '/data/curriculum',
        CURRICULUM_REMOTE_DIR: '/data/remote-curriculum',
        CURRICULUM_URL: '   ',
      })
    ).toBe(path.resolve('/data/curriculum'));

    expect(resolveCurriculumBaseDir({})).toBe(path.resolve('./examples/sample-curriculum'));
  });

  it('resolves a single extracted curriculum subdirectory inside a base dir', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'curricle-remote-'));
    try {
      const pkgDir = path.join(tmpDir, 'maths-nesy');
      fs.mkdirSync(pkgDir);
      fs.writeFileSync(path.join(pkgDir, 'program.yaml'), 'program: {}');
      expect(resolveActiveCurriculumDir(tmpDir)).toBe(pkgDir);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('rejects non-http(s) resource URLs such as javascript: and data:', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'curricle-xss-url-'));
    try {
      fs.mkdirSync(path.join(tmpDir, 'courses'));
      const baseProgram = fs.readFileSync(
        path.resolve('examples/sample-curriculum/program.yaml'),
        'utf8'
      );
      for (const badUrl of ['javascript:alert(1)', 'data:text/html,<script>alert(1)</script>']) {
        const replaced = baseProgram.replace(/url:\s*"?https:\/\/[^\n"]+?"?/, `url: "${badUrl}"`);
        expect(replaced).not.toBe(baseProgram);
        fs.writeFileSync(path.join(tmpDir, 'program.yaml'), replaced);
        expect(() => loadCurriculumFromDir(tmpDir)).toThrow();
      }
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
