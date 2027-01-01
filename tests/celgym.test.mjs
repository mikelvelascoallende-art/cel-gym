import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const catalog = JSON.parse(
  fs.readFileSync(path.join(ROOT, 'src', 'data', 'exercisesCatalog.json'), 'utf8'),
);

test('Catalog integrity: >=250 curated Spanish exercises with valid fields and existing local images', () => {
  assert.ok(catalog.length >= 250, `Expected >=250 exercises, got ${catalog.length}`);
  const ids = new Set();
  let homeReady = 0;
  let bandsReady = 0;
  const homeSet = new Set(['bodyweight', 'mat', 'resistance_bands']);
  const homeMuscles = new Set();

  for (const ex of catalog) {
    assert.ok(ex.id && !ids.has(ex.id), `Duplicate or empty id: ${ex.id}`);
    ids.add(ex.id);
    assert.ok(ex.name && ex.name.length >= 3, `Invalid name for ${ex.id}`);
    assert.ok(Array.isArray(ex.primaryMuscles) && ex.primaryMuscles.length >= 1, `Missing primaryMuscles on ${ex.id}`);
    assert.ok(Array.isArray(ex.requiredEquipment) && ex.requiredEquipment.length >= 1, `Missing requiredEquipment on ${ex.id}`);
    assert.ok(Array.isArray(ex.instructions) && ex.instructions.length >= 3, `Need >=3 instructions on ${ex.id}`);
    assert.ok(Array.isArray(ex.commonMistakes) && ex.commonMistakes.length >= 2, `Need >=2 mistakes on ${ex.id}`);
    assert.ok(Array.isArray(ex.tips) && ex.tips.length >= 2, `Need >=2 tips on ${ex.id}`);
    assert.ok(typeof ex.breathing === 'string' && ex.breathing.length > 10, `Missing breathing on ${ex.id}`);

    if (ex.requiredEquipment.every((eq) => homeSet.has(eq))) {
      homeReady++;
      for (const m of ex.primaryMuscles) homeMuscles.add(m);
    }
    if (ex.requiredEquipment.includes('resistance_bands')) {
      bandsReady++;
    }

    for (const imgRel of ex.images ?? []) {
      const diskPath = path.join(ROOT, 'public', imgRel.replace(/^\//, ''));
      assert.ok(fs.existsSync(diskPath), `Missing image asset: ${diskPath} (exercise ${ex.id})`);
      const stat = fs.statSync(diskPath);
      assert.ok(stat.size > 1000, `Suspiciously tiny image asset (${stat.size}B): ${diskPath}`);
    }
  }

  assert.ok(homeReady >= 100, `Expected >=100 home-ready exercises, got ${homeReady}`);
  assert.ok(bandsReady >= 30, `Expected >=30 resistance band exercises, got ${bandsReady}`);
  for (const requiredMuscle of ['chest', 'lats', 'upper_back', 'shoulders', 'biceps', 'triceps', 'core', 'quads', 'hamstrings', 'glutes', 'calves']) {
    assert.ok(homeMuscles.has(requiredMuscle), `Home exercises missing coverage for ${requiredMuscle}`);
  }
});

test('Default routines reference only valid catalog exercise IDs', () => {
  const routinesSrc = fs.readFileSync(path.join(ROOT, 'src', 'data', 'defaultRoutines.ts'), 'utf8');
  const ids = new Set(catalog.map((e) => e.id));
  const matches = [...routinesSrc.matchAll(/exerciseId:\s*'([^']+)'/g)].map((m) => m[1]);
  assert.ok(matches.length >= 40, `Expected >=40 template exercise references, got ${matches.length}`);
  for (const ref of matches) {
    assert.ok(ids.has(ref), `Default routine references missing exerciseId: ${ref}`);
  }
});

test('Stats engine: 1RM Epley, PR detection, weekly streak, muscle sets, rotation and CSV export', async () => {
  const stats = await import('../src/utils/stats.ts');
  const exercisesById = new Map(catalog.map((e) => [e.id, e]));

  // 1RM Epley
  assert.equal(stats.estimate1RM(100, 1), 100);
  assert.equal(stats.estimate1RM(90, 10), 120);
  assert.equal(stats.estimate1RM(0, 10), 0);

  // Prior session with 70kg x 8 bench press and 45s plank
  const prior = [
    {
      id: 'ws-1',
      routineId: 'tpl-gym-torso-a',
      routineName: 'Torso A',
      environment: 'gym',
      startedAt: '2026-12-21T10:00:00.000Z', // Previous Monday
      finishedAt: '2026-12-21T11:00:00.000Z',
      durationSec: 3600,
      exercises: [
        {
          id: 'el-1',
          exerciseId: 'bench-press-barbell',
          exerciseNameSnapshot: 'Press de banca plano con barra',
          sets: [
            { id: 's1', type: 'warmup', weightKg: 40, reps: 10, completed: true },
            { id: 's2', type: 'normal', weightKg: 70, reps: 8, completed: true },
          ],
        },
        {
          id: 'el-2',
          exerciseId: 'plank',
          exerciseNameSnapshot: 'Plancha abdominal isométrica',
          sets: [{ id: 's3', type: 'normal', durationSec: 45, completed: true }],
        },
      ],
    },
  ];

  // New session beating bench weight (75kg x 8) and plank duration (60s), warmup ignored
  const current = {
    id: 'ws-2',
    routineId: 'tpl-gym-torso-a',
    routineName: 'Torso A',
    environment: 'gym',
    startedAt: '2026-12-29T10:00:00.000Z',
    finishedAt: '2026-12-29T11:00:00.000Z',
    durationSec: 3600,
    exercises: [
      {
        id: 'el-3',
        exerciseId: 'bench-press-barbell',
        exerciseNameSnapshot: 'Press de banca plano con barra',
        sets: [
          { id: 's4', type: 'warmup', weightKg: 90, reps: 1, completed: true }, // warmup must NOT trigger PR
          { id: 's5', type: 'normal', weightKg: 75, reps: 8, completed: true },
        ],
      },
      {
        id: 'el-4',
        exerciseId: 'plank',
        exerciseNameSnapshot: 'Plancha abdominal isométrica',
        sets: [{ id: 's6', type: 'normal', durationSec: 60, completed: true }],
      },
    ],
  };

  const { sessionWithPRs, prs } = stats.detectAndMarkSessionPRs(current, prior, exercisesById);
  assert.equal(prs.length, 2);
  assert.equal(prs[0].metric, 'weight');
  assert.equal(prs[0].value, 75);
  assert.equal(prs[1].metric, 'duration');
  assert.equal(prs[1].value, 60);
  assert.equal(sessionWithPRs.exercises[0].sets[0].isPR, false, 'Warmup set must never be marked PR');
  assert.equal(sessionWithPRs.exercises[0].sets[1].isPR, true);

  // Weekly streak (goal = 1 session/week, 2 consecutive weeks trained)
  const streak = stats.computeWeeklyStreak([...prior, sessionWithPRs], 1, new Date('2026-12-31T12:00:00.000Z'));
  assert.equal(streak, 2);

  // Weekly muscle sets (only sessions in last 7 days: current only, 1 normal set bench = chest +1, triceps +0.5, shoulders +0.5)
  const muscles = stats.computeWeeklyMuscleSets(
    [...prior, sessionWithPRs],
    exercisesById,
    7,
    new Date('2026-12-31T12:00:00.000Z'),
  );
  assert.equal(muscles.chest, 1);
  assert.equal(muscles.triceps, 0.5);
  assert.equal(muscles.core, 1);

  // Muscle recency (days elapsed within 7 days: Dec 29 vs Dec 31 = 2 days ago)
  const recency = stats.computeMuscleRecencyDays(
    [...prior, sessionWithPRs],
    exercisesById,
    7,
    new Date('2026-12-31T12:00:00.000Z'),
  );
  assert.equal(recency.chest, 2);
  assert.equal(recency.core, 2);
  assert.equal(recency.quads, undefined);
  assert.equal(stats.formatRecencyShort(0), 'Hoy');
  assert.equal(stats.formatRecencyShort(1), 'Ayer');
  assert.equal(stats.formatRecencyShort(3), 'Hace 3 d');

  // Rotation suggestion
  const routines = [
    { id: 'tpl-gym-torso-a', name: 'Torso A', environment: 'gym', rotationOrder: 1, exercises: [], createdAt: '', updatedAt: '' },
    { id: 'tpl-gym-pierna-a', name: 'Pierna A', environment: 'gym', rotationOrder: 2, exercises: [], createdAt: '', updatedAt: '' },
  ];
  const next = stats.suggestNextRoutine(routines, [sessionWithPRs], 'gym');
  assert.equal(next?.id, 'tpl-gym-pierna-a');

  // CSV export
  const csv = stats.exportSessionsToCsv([sessionWithPRs]);
  assert.ok(csv.startsWith('\uFEFFfecha,entorno,rutina'));
  assert.ok(csv.includes('Press de banca plano con barra'));
});

test('Substitution engine prioritizes available home/band alternatives for gym bench press', async () => {
  const exMod = await import('../src/data/exercises.ts');
  const bench = catalog.find((e) => e.id === 'bench-press-barbell');
  assert.ok(bench);

  const subs = exMod.findExerciseSubstitutes(
    bench,
    catalog,
    ['bodyweight', 'mat', 'resistance_bands'],
    5,
  );
  assert.ok(subs.length >= 3);
  assert.equal(subs[0].availableInCurrentEnv, true);
  assert.ok(subs[0].exercise.primaryMuscles.includes('chest'));
});

test('Routine survey generator builds valid, equipment-compliant plans for Home, Gym, Hybrid and popular splits', async () => {
  const gen = await import('../src/utils/routineGenerator.ts');
  const exMod = await import('../src/data/exercises.ts');
  const homeEq = ['bodyweight', 'mat', 'resistance_bands'];
  const gymEq = [
    'bodyweight', 'mat', 'resistance_bands', 'dumbbells', 'barbell',
    'bench', 'pullup_bar', 'kettlebell', 'cable', 'machine', 'cardio_machine',
  ];
  const byId = new Map(catalog.map((e) => [e.id, e]));

  const cases = [
    { situation: 'home', goal: 'hypertrophy', daysPerWeek: 3, sessionMinutes: 45, experience: 'intermediate', preferredSplit: 'auto', focusArea: 'balanced', includeCardioFinisher: false, expectedDays: 3, expectedSplit: 'full_body' },
    { situation: 'gym', goal: 'strength', daysPerWeek: 4, sessionMinutes: 60, experience: 'advanced', preferredSplit: 'auto', focusArea: 'legs_glutes', includeCardioFinisher: false, expectedDays: 4, expectedSplit: 'phul' },
    { situation: 'hybrid', goal: 'fat_loss', daysPerWeek: 4, sessionMinutes: 30, experience: 'beginner', preferredSplit: 'upper_lower', focusArea: 'core_mobility', includeCardioFinisher: true, expectedDays: 4, expectedSplit: 'upper_lower' },
    { situation: 'gym', goal: 'hypertrophy', daysPerWeek: 5, sessionMinutes: 45, experience: 'intermediate', preferredSplit: 'auto', focusArea: 'back_shoulders', includeCardioFinisher: false, expectedDays: 5, expectedSplit: 'ulppl' },
    { situation: 'gym', goal: 'hypertrophy', daysPerWeek: 6, sessionMinutes: 45, experience: 'intermediate', preferredSplit: 'ppl', focusArea: 'upper_push', includeCardioFinisher: false, expectedDays: 6, expectedSplit: 'ppl' },
  ];

  for (const tc of cases) {
    const plan = gen.generatePlanFromSurvey(tc, catalog, homeEq, gymEq);
    assert.equal(plan.resolvedSplit, tc.expectedSplit);
    assert.equal(plan.routines.length, tc.expectedDays);

    for (const rt of plan.routines) {
      assert.ok(rt.exercises.length >= 4, `Too few exercises in ${rt.name}`);
      const eq = rt.environment === 'home' ? homeEq : gymEq;
      for (const item of rt.exercises) {
        const meta = byId.get(item.exerciseId);
        assert.ok(meta, `Unknown exercise ${item.exerciseId}`);
        assert.ok(
          exMod.isExerciseAvailable(meta, eq),
          `Exercise ${meta.name} not compatible with ${rt.environment} equipment!`,
        );
      }
    }
  }
});

test('Update checker: version sync with package.json, SemVer comparison and GitHub release parsing', async () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  const verMod = await import('../src/utils/appVersion.ts');
  const updMod = await import('../src/utils/updateChecker.ts');

  assert.equal(verMod.APP_VERSION, pkg.version, 'APP_VERSION must match package.json version');

  assert.equal(updMod.compareSemver('v1.3.0', '1.2.2'), 1);
  assert.equal(updMod.compareSemver('1.10.0', '1.9.9'), 1);
  assert.equal(updMod.compareSemver('v1.3.0', '1.3.0'), 0);
  assert.equal(updMod.compareSemver('1.2.2', 'v1.3.0'), -1);
  assert.equal(updMod.compareSemver('v1.3.1-b12', '1.3.0'), 1);

  const parsed = updMod.parseGithubReleasePayload({
    tag_name: 'v1.4.0',
    name: 'Cel-gym v1.4.0',
    html_url: 'https://github.com/mikelvelascoallende-art/cel-gym/releases/tag/v1.4.0',
    published_at: '2027-01-02T10:00:00Z',
    body: 'Nuevas mejoras',
    assets: [
      {
        name: 'checksums.txt',
        browser_download_url: 'https://github.com/mikelvelascoallende-art/cel-gym/releases/download/v1.4.0/checksums.txt',
        size: 128,
      },
      {
        name: 'Cel-gym-v1.4.0.apk',
        browser_download_url: 'https://github.com/mikelvelascoallende-art/cel-gym/releases/download/v1.4.0/Cel-gym-v1.4.0.apk',
        size: 10900000,
      },
    ],
  });
  assert.ok(parsed);
  assert.equal(parsed.version, '1.4.0');
  assert.equal(parsed.apkName, 'Cel-gym-v1.4.0.apk');
  assert.ok(parsed.apkUrl.endsWith('.apk'));
  assert.equal(updMod.formatApkSize(parsed.apkSizeBytes), '10.4 MB');

  const evalUp = updMod.evaluateUpdateState(parsed, '2027-01-02T10:05:00Z', '1.3.0');
  assert.equal(evalUp.status, 'update_available');

  const evalSame = updMod.evaluateUpdateState(parsed, '2027-01-02T10:05:00Z', '1.4.0');
  assert.equal(evalSame.status, 'up_to_date');

  // Security allowlist: untrusted download/release URLs must be rejected
  assert.equal(updMod.isAllowedReleaseUrl('https://evil.example.com/fake.apk'), false);
  assert.equal(updMod.isAllowedReleaseUrl('http://github.com/mikelvelascoallende-art/cel-gym/releases/tag/v1.4.0'), false);
  const tampered = updMod.parseGithubReleasePayload({
    tag_name: 'v9.9.9',
    html_url: 'https://evil.example.com/phishing',
    assets: [
      {
        name: 'Cel-gym-v9.9.9.apk',
        browser_download_url: 'https://evil.example.com/malware.apk',
        size: 1234,
      },
    ],
  });
  assert.ok(tampered);
  assert.equal(tampered.releaseUrl, verMod.RELEASES_PAGE_URL);
  assert.equal(tampered.apkUrl, verMod.RELEASES_PAGE_URL);
});
