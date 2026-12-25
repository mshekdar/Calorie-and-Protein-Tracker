import { readFileSync, existsSync } from 'node:fs';
import * as XLSX from 'xlsx';
import { hasScaleMetrics } from '../lib/bodyMetrics';
import { buildTracker, macroSplit, proteinDensity } from '../lib/derive';
import { downloadWorkbook } from '../lib/onedrive';
import { parseWorkbook, SyncError } from '../lib/parseWorkbook';
import { buildWorkoutWeek } from '../lib/workouts';
import type { Snapshot } from '../lib/types';

let failures = 0;
function check(label: string, ok: boolean, detail = ''): void {
  if (ok) {
    console.log(`  ok   ${label}`);
  } else {
    failures += 1;
    console.log(`  FAIL ${label}${detail ? ` — ${detail}` : ''}`);
  }
}
function approx(a: number | null | undefined, b: number, eps = 1e-6): boolean {
  return a != null && Math.abs(a - b) <= eps;
}
function loadEnvLocal(): void {
  if (!existsSync('.env.local')) return;
  for (const line of readFileSync('.env.local', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}

interface FixtureOpts {
  dishMaster?: unknown[][];
  dailyTracker?: unknown[][];
  dailySummary?: unknown[][];
  bmr?: unknown[][];
  dayCards?: unknown[][];
  weeklySummary?: unknown[][];
  omit?: string[];
}

function makeWorkbook(o: FixtureOpts): Buffer {
  const wb = XLSX.utils.book_new();
  if (!o.omit?.includes('Dish Master')) {
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet(
        o.dishMaster ?? [
          ['Dish', 'Category', 'Serving', 'Approx. grams', 'Calories (kcal)', 'Protein (g)', 'Fibre (g)', 'Carbs (g)', 'Fat (g)'],
          ['Roti', 'Breads', '1 piece', 40, 110, 3, 2, 20, 3],
          ['Dal', 'Dal', '1 katori', 150, 150, 8, 4, 20, 4],
        ],
      ),
      'Dish Master',
    );
  }
  if (!o.omit?.includes('Daily Tracker')) {
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet(
        o.dailyTracker ?? [
          ['Protein & Calorie Tracker'],
          ['Show date', 46375, 'Calorie goal', 2000, 'Protein goal (g)', 115],
          [],
          ['Date', 'Meal', 'Dish (select)', 'Portions', 'Serving size', 'Calories', 'Protein (g)', 'Fibre (g)', 'Carbs (g)', 'Fat (g)'],
          [46372, 'Breakfast', 'Roti', 2, '1 piece', 220, 6, 4, 40, 6],
        ],
      ),
      'Daily Tracker',
    );
  }
  if (!o.omit?.includes('Daily Summary')) {
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet(
        o.dailySummary ?? [
          ['Date', 'Calories', 'Protein (g)', 'Weight (kg)', 'Waist (cm)'],
          [46372, 220, 6, 70, 80],
        ],
      ),
      'Daily Summary',
    );
  }
  if (!o.omit?.includes('BMR')) {
    XLSX.utils.book_append_sheet(
      wb,
      XLSX.utils.aoa_to_sheet(
        o.bmr ?? [
          ['Basal Metabolic Rate'],
          ['Weight (kg)', 74],
          ['Height (cm)', 171],
          ['Age (years)', 34],
          ['Sex (Male / Female)', 'Male'],
          ['Activity factor', 1.55],
        ],
      ),
      'BMR',
    );
  }
  if (o.dayCards) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(o.dayCards), 'Day Cards');
  }
  if (o.weeklySummary) {
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(o.weeklySummary), 'Weekly Summary');
  }
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

function fixtureChecks(snapshot: Snapshot): void {
  console.log('\nReal workbook fixture');
  check('104 dishes', snapshot.dishes.length === 104, `got ${snapshot.dishes.length}`);
  check('60 log entries', snapshot.logEntries.length === 60, `got ${snapshot.logEntries.length}`);
  check('goals 2000 kcal / 115 g', snapshot.goals.calories === 2000 && snapshot.goals.protein === 115);
  check('required tabs listed', ['Dish Master', 'Daily Tracker', 'Daily Summary', 'BMR'].every((t) => snapshot.source.tabs.includes(t)));
  check('2 body metric dates parsed', snapshot.bodyMetrics.length === 2 && snapshot.bodyMetrics[0].date === '2026-12-16' && snapshot.bodyMetrics[1].date === '2026-12-20', JSON.stringify(snapshot.bodyMetrics.map((m) => m.date)));
  check(
    'one strength session parsed: 55 min on 17 Dec',
    snapshot.strengthSessions?.length === 1 &&
      snapshot.strengthSessions[0].date === '2026-12-17' &&
      snapshot.strengthSessions[0].minutes === 55,
    JSON.stringify(snapshot.strengthSessions),
  );

  const tracker = buildTracker(snapshot, '2026-12-20');
  check('range 2026-12-16 → 2026-12-20', tracker.rangeStart === '2026-12-16' && tracker.rangeEnd === '2026-12-20', `${tracker.rangeStart} → ${tracker.rangeEnd}`);
  check('5 logged days', tracker.loggedDays.length === 5, `got ${tracker.loggedDays.length}`);

  const d16 = tracker.dayByDate.get('2026-12-16')!;
  const d17 = tracker.dayByDate.get('2026-12-17')!;
  const d18 = tracker.dayByDate.get('2026-12-18')!;
  const d19 = tracker.dayByDate.get('2026-12-19')!;
  const d20 = tracker.dayByDate.get('2026-12-20')!;
  check('16th total 1672.5 kcal / 73.8 g P', approx(d16.totals.kcal, 1672.5) && approx(d16.totals.protein, 73.8), `${d16.totals.kcal} / ${d16.totals.protein}`);
  check('17th total 1895.966… kcal / 86.84 g P', approx(d17.totals.kcal, 1895.9666666666667, 1e-6) && approx(d17.totals.protein, 86.84), `${d17.totals.kcal} / ${d17.totals.protein}`);
  check('18th total 1717.44 kcal / 103.984 g P', approx(d18.totals.kcal, 1717.44) && approx(d18.totals.protein, 103.984), `${d18.totals.kcal} / ${d18.totals.protein}`);
  check('19th total 1696.916… kcal / 123.675 g P', approx(d19.totals.kcal, 1696.9166666666667, 1e-6) && approx(d19.totals.protein, 123.675), `${d19.totals.kcal} / ${d19.totals.protein}`);
  check('20th total 520 kcal / 27.3 g P / 6 g fibre / 71.5 g carbs / 14.05 g fat', approx(d20.totals.kcal, 520) && approx(d20.totals.protein, 27.3) && approx(d20.totals.fibre, 6) && approx(d20.totals.carbs, 71.5) && approx(d20.totals.fat, 14.05), `${d20.totals.kcal}/${d20.totals.protein}/${d20.totals.fibre}/${d20.totals.carbs}/${d20.totals.fat}`);
  check('16th fibre 24.5 / carbs 236.5 / fat 47.25', approx(d16.totals.fibre, 24.5) && approx(d16.totals.carbs, 236.5) && approx(d16.totals.fat, 47.25), `${d16.totals.fibre}/${d16.totals.carbs}/${d16.totals.fat}`);
  check('16–18th calorie status on_target', [d16, d17, d18].every((d) => d.calorieStatus === 'on_target'));
  check('16–18th protein status short', [d16, d17, d18].every((d) => d.proteinStatus === 'short'));
  check('19th (completed) logged: calories on_target, protein target_hit', d19.logged && d19.calorieStatus === 'on_target' && d19.proteinStatus === 'target_hit', `${d19.calorieStatus}/${d19.proteinStatus}`);
  check('20th (today) logged: calories in_progress, protein in_progress', d20.logged && d20.calorieStatus === 'in_progress' && d20.proteinStatus === 'in_progress' && d20.meals.length === 1 && d20.entries.length === 2, `${d20.calorieStatus}/${d20.proteinStatus}`);
  check('16th has weight 74 kg', d16.weightKg === 74 && d16.waistCm == null && !hasScaleMetrics(d16.metric));
  check('17th has no body metrics but 55 strength minutes', d17.weightKg == null && d17.metric == null && d17.strengthMinutes === 55, String(d17.strengthMinutes));
  check('20th has weight 73.8 kg and all scale readings', d20.weightKg === 73.8 && d20.metric != null && hasScaleMetrics(d20.metric) && d20.metric.bodyFatPct === 24.2);

  const m20 = snapshot.bodyMetrics.find((m) => m.date === '2026-12-20')!;
  check(
    '20 Dec scale metrics (17 values) parse from Daily Summary',
    m20.weightKg === 73.8 &&
      m20.waistCm == null &&
      m20.bodyFatPct === 24.2 &&
      m20.bmi === 25 &&
      m20.fatMassKg === 17.9 &&
      m20.muscleRatePct === 71.1 &&
      m20.muscleMassKg === 52.5 &&
      m20.skeletalMusclePct === 52.1 &&
      m20.boneMassKg === 2.9 &&
      m20.proteinPct === 20 &&
      m20.proteinMassKg === 14.8 &&
      m20.bodyWaterPct === 51.9 &&
      m20.waterWeightKg === 38.3 &&
      m20.subcutaneousFatPct === 16.2 &&
      m20.visceralFat === 9.3 &&
      m20.bodyAgeYears === 35 &&
      m20.scaleBmrKcal === 1577 &&
      m20.fatFreeMassKg === 55.9 &&
      m20.idealBodyWeightKg === 65.1,
    JSON.stringify(m20),
  );

  const w = tracker.weeks.find((x) => x.start === '2026-12-14')!;
  check('week of 14 Dec exists, is current week', !!w && w.isCurrentWeek && w.end === '2026-12-20');
  check('week days logged 5', w.daysLogged === 5, String(w.daysLogged));
  check('week avg kcal 1500.5647', approx(w.avgKcal, 7502.823333333334 / 5, 1e-6), String(w.avgKcal));
  check('week avg protein 83.1198', approx(w.avgProtein, 83.1198, 1e-6), String(w.avgProtein));
  check('week avg fibre 21.0535', approx(w.avgFibre, 21.053466666666668, 1e-6), String(w.avgFibre));
  check('week avg carbs 186.6927', approx(w.avgCarbs, 186.69273333333334, 1e-6), String(w.avgCarbs));
  check('week avg fat 47.1025', approx(w.avgFat, 47.10253333333334, 1e-6), String(w.avgFat));
  check('week avg weight 73.9', approx(w.avgWeightKg, 73.9));
  check('week avg waist null', w.avgWaistCm == null);
  check('week calorie target days 4 (today in progress not counted)', w.calorieTargetDays === 4, String(w.calorieTargetDays));
  check('week protein target days 1 (19th hit target)', w.proteinTargetDays === 1, String(w.proteinTargetDays));
  check(
    'week challenge 1/3 strength in progress, 55 min, one session on 17 Dec',
    w.strengthSessions.length === 1 &&
      w.strengthSessions[0].date === '2026-12-17' &&
      w.strengthMinutes === 55 &&
      w.challengeStatus === 'in_progress',
    JSON.stringify({ sessions: w.strengthSessions, minutes: w.strengthMinutes, status: w.challengeStatus }),
  );
  check(
    'currentWeek is Monday 14 Dec → Sunday 20 Dec with same challenge',
    tracker.currentWeek.start === '2026-12-14' &&
      tracker.currentWeek.end === '2026-12-20' &&
      tracker.currentWeek.challengeStatus === 'in_progress',
    `${tracker.currentWeek.start} → ${tracker.currentWeek.end}`,
  );
  const nextWeekTracker = buildTracker(snapshot, '2026-12-21');
  const prevWeek = nextWeekTracker.weeks.find((x) => x.start === '2026-12-14')!;
  check(
    'next Monday closes 14–20 Dec as missed (1/3) and opens 21–27 Dec at 0/3 in progress',
    prevWeek.challengeStatus === 'missed' &&
      nextWeekTracker.currentWeek.start === '2026-12-21' &&
      nextWeekTracker.currentWeek.end === '2026-12-27' &&
      nextWeekTracker.currentWeek.strengthSessions.length === 0 &&
      nextWeekTracker.currentWeek.challengeStatus === 'in_progress',
    JSON.stringify({
      prev: prevWeek.challengeStatus,
      current: nextWeekTracker.currentWeek.start,
      currentStatus: nextWeekTracker.currentWeek.challengeStatus,
    }),
  );

  check('latest weight 73.8 on 2026-12-20', snapshot.profile.weightKg === 73.8 && snapshot.profile.weightDate === '2026-12-20');
  check('height 171, age 34, male, activity 1.55', snapshot.profile.heightCm === 171 && snapshot.profile.ageYears === 34 && snapshot.profile.sex === 'Male' && snapshot.profile.activityFactor === 1.55);
  check('BMR 1641.75', approx(snapshot.profile.bmr, 1641.75));
  check('TDEE 2544.7125', approx(snapshot.profile.tdee, 2544.7125));
  check('energy balance -544.7125', approx(snapshot.profile.energyBalance, -544.7125));

  const byCode = (c: string) => snapshot.warnings.filter((x) => x.code === c);
  check('no missing dish / duplicate / unknown meal warnings', byCode('missing_dish').length === 0 && byCode('duplicate_dish').length === 0 && byCode('unknown_meal').length === 0);
  const mism = byCode('macro_mismatch').map((x) => x.dish).sort();
  check(
    '4 macro mismatches: Greek Yogurt, Buttermilk (Chaas), Cucumber, Black Coffee (no sugar)',
    JSON.stringify(mism) === JSON.stringify(['Black Coffee (no sugar)', 'Buttermilk (Chaas)', 'Cucumber', 'Greek Yogurt']),
    JSON.stringify(mism),
  );
  check('no broken Day Cards formulas in current workbook', byCode('broken_day_cards').length === 0, `${byCode('broken_day_cards').length} warnings`);

  check('recomputed from catalog (all catalog)', snapshot.logEntries.every((e) => e.macroSource === 'catalog'));
  const phulka = snapshot.logEntries.find((e) => e.dish === 'Phulka (no ghee)' && approx(e.portions, 3.5))!;
  check('Phulka 3.5 portions recomputed to 280 kcal / 8.75 g P', approx(phulka.kcal, 280) && approx(phulka.protein, 8.75));

  const yogurt = snapshot.dishes.find((d) => d.name === 'Greek Yogurt')!;
  check('Greek Yogurt density = 11.25 g / 100 kcal', approx(yogurt.proteinPer100Kcal, (9 / 80) * 100));
  check('Roti protein density 3.18', approx(proteinDensity(3.5, 110), 3.1818181818181817, 1e-9));
  const split = macroSplit(d16.totals)!;
  check('macro split sums to 100', approx(split.protein + split.carbs + split.fat, 100, 1e-9));
  check('trend weight has two points (16 Dec 74, 20 Dec 73.8)', tracker.weights.length === 2 && tracker.weights[0].date === '2026-12-16' && tracker.weights[0].value === 74 && tracker.weights[1].date === '2026-12-20' && tracker.weights[1].value === 73.8);
  check('trend waist has zero points', tracker.waists.length === 0);
  check('scale series has one date (20 Dec)', tracker.scaleMetrics.length === 1 && tracker.scaleMetrics[0].date === '2026-12-20' && tracker.latestScale?.bodyFatPct === 24.2);
  check('intake series has 5 logged points', tracker.intake.length === 5);
}

function syntheticChecks(): void {
  console.log('\nSynthetic workbook rules');
  // Missing dish fallback + unknown meal + duplicate dish + macro mismatch
  const wb = makeWorkbook({
    dishMaster: [
      ['Dish', 'Category', 'Serving', 'Approx. grams', 'Calories (kcal)', 'Protein (g)', 'Fibre (g)', 'Carbs (g)', 'Fat (g)'],
      ['Roti', 'Breads', '1 piece', 40, 110, 3, 2, 20, 3],
      ['Roti', 'Breads', '1 piece (dup)', 45, 120, 4, 2, 22, 3],
      ['Mystery', 'Other', '1 bowl', 100, 100, 20, 0, 0, 0],
    ],
    dailyTracker: [
      ['Protein & Calorie Tracker'],
      ['Show date', 46375, 'Calorie goal', 2000, 'Protein goal (g)', 115],
      [],
      ['Date', 'Meal', 'Dish (select)', 'Portions', 'Serving size', 'Calories', 'Protein (g)', 'Fibre (g)', 'Carbs (g)', 'Fat (g)'],
      [46372, 'Breakfast', 'Roti', 2, '1 piece', 220, 6, 4, 40, 6],
      [46372, 'Brunch', 'Ghost Dish', 1.5, 'saved serving', 300, 15, 3, 30, 10],
      [46372, 'Lunch', 'Roti', 1, '1 piece', 110, 3, 2, 20, 3],
      [46373, 'Dinner', '', 1, '1 piece', 100, 1, 1, 1, 1],
      [46373, 'Dinner', 'Roti', 0, '1 piece', 110, 3, 2, 20, 3],
    ],
    dailySummary: [
      ['Date', 'Calories', 'Protein (g)', 'Weight (kg)', 'Waist (cm)'],
      [46372, 220, 6, 70, 80],
      [46373, 0, 0, 71, 79],
    ],
  });
  const snap = parseWorkbook(wb, { fetchedAt: '2026-12-19T10:00:00.000Z', fileName: 'test.xlsx' });
  check('duplicate Roti skipped, 2 unique dishes kept with first Roti', snap.dishes.length === 2 && snap.dishes[0].serving === '1 piece');
  check('duplicate dish warning emitted', snap.warnings.some((w) => w.code === 'duplicate_dish' && w.dish === 'Roti'));
  check('Mystery is a macro mismatch (100 kcal vs 80 from 20P)', snap.warnings.some((w) => w.code === 'macro_mismatch' && w.dish === 'Mystery'));
  check('only 3 valid entries parsed', snap.logEntries.length === 3, `got ${snap.logEntries.length}`);
  const roti = snap.logEntries.find((e) => e.meal === 'Breakfast')!;
  check('Roti matches first duplicate: 2 × 110 = 220 kcal', approx(roti.kcal, 220) && approx(roti.carbs, 40));
  const ghost = snap.logEntries.find((e) => e.dish === 'Ghost Dish')!;
  check('missing dish uses saved row values (not multiplied)', approx(ghost.kcal, 300) && approx(ghost.protein, 15) && ghost.macroSource === 'logged' && ghost.serving === 'saved serving');
  const ghostWarn = snap.warnings.find((w) => w.code === 'missing_dish')!;
  check('missing dish warning carries entryId', ghostWarn?.entryId === ghost.id && ghostWarn?.date === '2026-12-16');
  check('unknown meal kept as "Brunch" with warning', ghost.meal === 'Brunch' && snap.warnings.some((w) => w.code === 'unknown_meal' && w.entryId === ghost.id));
  check('two body metric rows parsed', snap.bodyMetrics.length === 2);
  check(
    'missing scale columns parse as null scale fields',
    snap.bodyMetrics.every((m) => !hasScaleMetrics(m) && m.bodyFatPct === null && m.scaleBmrKcal === null),
  );
  check('missing Strength (min) column parses with no strength sessions', Array.isArray(snap.strengthSessions) && snap.strengthSessions.length === 0, JSON.stringify(snap.strengthSessions));
  check(
    'missing activity columns parse with no activity days and no steps goal',
    Array.isArray(snap.activityDays) && snap.activityDays.length === 0 && snap.goals.stepsPerWeek === null,
    JSON.stringify({ activityDays: snap.activityDays, stepsPerWeek: snap.goals.stepsPerWeek }),
  );
  check('latest weight 71 kg on 17 Dec used for BMR', snap.profile.weightKg === 71 && snap.profile.weightDate === '2026-12-17');
  const tracker = buildTracker(snap, '2026-12-19');
  const day16 = tracker.dayByDate.get('2026-12-16')!;
  check('meals ordered Breakfast → Lunch → Brunch (unknown trailing)', day16.meals.map((m) => m.meal).join(',') === 'Breakfast,Lunch,Brunch');
  check('day 16 total includes fallback: 220 + 300 + 110 = 630', approx(day16.totals.kcal, 630));
  check('waist-only day (17 Dec) is not a logged day but keeps metrics', !tracker.dayByDate.get('2026-12-17')!.logged && tracker.dayByDate.get('2026-12-17')!.waistCm === 79);

  // Scale readings added in Daily Summary columns AC:AS are optional and parsed by header
  const scaleHeaders = [
    'Scale body fat (%)',
    'Scale BMI',
    'Scale fat mass (kg)',
    'Scale muscle rate (%)',
    'Scale muscle mass (kg)',
    'Scale skeletal muscle (%)',
    'Scale bone mass (kg)',
    'Scale protein (%)',
    'Scale protein mass (kg)',
    'Scale body water (%)',
    'Scale water weight (kg)',
    'Scale subcutaneous fat (%)',
    'Scale visceral fat',
    'Scale body age (years)',
    'Scale BMR (kcal)',
    'Scale fat-free body mass (kg)',
    'Scale ideal body weight (kg)',
  ];
  const scaleWb = makeWorkbook({
    dailySummary: [
      ['Date', 'Calories', 'Protein (g)', 'Weight (kg)', 'Waist (cm)', 'Water (glasses)', ...scaleHeaders],
      [46370, 500, 20, 75, 85, 2, 25.5, 26, 19.1, 70, 51, 50, 3, 19, 14, 50, 37, 17, 10, 36, 1550, 55, 64],
      [46371, null, null, null, null, null, 24],
      [46371, null, null, null, null, null, null, 25.5],
    ],
  });
  const scaleSnap = parseWorkbook(scaleWb, { fetchedAt: 'x', fileName: 'scale.xlsx' });
  check('2 body metric dates parsed with scale columns', scaleSnap.bodyMetrics.length === 2, JSON.stringify(scaleSnap.bodyMetrics.map((m) => m.date)));
  const sm14 = scaleSnap.bodyMetrics.find((m) => m.date === '2026-12-14')!;
  check(
    'all 17 scale readings parsed with units columns',
    sm14.bodyFatPct === 25.5 &&
      sm14.bmi === 26 &&
      sm14.fatMassKg === 19.1 &&
      sm14.muscleRatePct === 70 &&
      sm14.muscleMassKg === 51 &&
      sm14.skeletalMusclePct === 50 &&
      sm14.boneMassKg === 3 &&
      sm14.proteinPct === 19 &&
      sm14.proteinMassKg === 14 &&
      sm14.bodyWaterPct === 50 &&
      sm14.waterWeightKg === 37 &&
      sm14.subcutaneousFatPct === 17 &&
      sm14.visceralFat === 10 &&
      sm14.bodyAgeYears === 36 &&
      sm14.scaleBmrKcal === 1550 &&
      sm14.fatFreeMassKg === 55 &&
      sm14.idealBodyWeightKg === 64 &&
      sm14.weightKg === 75 &&
      sm14.waistCm === 85,
    JSON.stringify(sm14),
  );
  const sm15 = scaleSnap.bodyMetrics.find((m) => m.date === '2026-12-15')!;
  check(
    'partial / duplicate-date scale rows merge and keep scale-only date',
    sm15.bodyFatPct === 24 && sm15.bmi === 25.5 && sm15.weightKg == null && hasScaleMetrics(sm15),
    JSON.stringify(sm15),
  );
  const scaleTracker = buildTracker(scaleSnap, '2026-12-16');
  const scaleDay15 = scaleTracker.dayByDate.get('2026-12-15')!;
  check(
    'scale-only date extends range but is not a logged day',
    scaleTracker.rangeStart === '2026-12-14' && scaleTracker.loggedDays.length === 1 && scaleTracker.loggedDays[0].date === '2026-12-16' && !scaleDay15.logged && scaleDay15.metric?.bodyFatPct === 24,
    `${scaleTracker.rangeStart} / ${scaleTracker.loggedDays.length}`,
  );
  check(
    'scale series tracks newest reading',
    scaleTracker.scaleMetrics.length === 2 && scaleTracker.latestScale?.date === '2026-12-15' && scaleTracker.latestScale?.bmi === 25.5,
  );

  // Weekly strength challenge: Monday–Sunday, 3 strength workouts, one per date with Strength (min) > 0
  const strengthWb = makeWorkbook({
    dailySummary: [
      ['Date', 'Calories', 'Protein (g)', 'Weight (kg)', 'Waist (cm)', 'Strength (min)'],
      [46370, null, null, null, null, 30], // Mon 14 Dec
      [46370, null, null, null, null, 40], // duplicate date row still counts as one workout (max minutes)
      [46371, null, null, null, null, 45], // Tue 15 Dec
      [46374, null, null, null, null, 20], // Fri 18 Dec
      [46375, null, null, null, null, 0], // Sat 19 Dec: 0 does not count
    ],
  });
  const strengthSnap = parseWorkbook(strengthWb, { fetchedAt: 'x', fileName: 'strength.xlsx' });
  check(
    'strength sessions parsed per positive date (0 ignored, duplicate date merged)',
    strengthSnap.strengthSessions?.length === 3 &&
      strengthSnap.strengthSessions.every((s, i) => s.date === ['2026-12-14', '2026-12-15', '2026-12-18'][i]) &&
      strengthSnap.strengthSessions[0].minutes === 40 &&
      strengthSnap.strengthSessions[2].minutes === 20,
    JSON.stringify(strengthSnap.strengthSessions),
  );
  const strengthTracker = buildTracker(strengthSnap, '2026-12-20');
  const challengeWeek = strengthTracker.currentWeek;
  check(
    'three strength sessions in Mon–Sun week pass the weekly challenge (105 min)',
    challengeWeek.start === '2026-12-14' &&
      challengeWeek.end === '2026-12-20' &&
      challengeWeek.strengthSessions.length === 3 &&
      challengeWeek.strengthMinutes === 105 &&
      challengeWeek.challengeStatus === 'passed',
    JSON.stringify({
      start: challengeWeek.start,
      count: challengeWeek.strengthSessions.length,
      minutes: challengeWeek.strengthMinutes,
      status: challengeWeek.challengeStatus,
    }),
  );
  const strengthDay14 = strengthTracker.dayByDate.get('2026-12-14')!;
  check(
    'strength-only dates extend the tracked range without becoming logged days',
    strengthTracker.rangeStart === '2026-12-14' &&
      strengthTracker.loggedDays.length === 1 &&
      strengthTracker.loggedDays[0].date === '2026-12-16' &&
      !strengthDay14.logged &&
      strengthDay14.strengthMinutes === 40 &&
      strengthDay14.metric == null,
    `${strengthTracker.rangeStart} / logged=${strengthTracker.loggedDays.length} / strength=${strengthDay14.strengthMinutes}`,
  );

  // Sunday vs Monday attribution: Sun 20 Dec is still the 14–20 week; Mon 21 Dec starts a fresh week
  const boundaryWb = makeWorkbook({
    dailySummary: [
      ['Date', 'Calories', 'Protein (g)', 'Weight (kg)', 'Waist (cm)', 'Strength (min)'],
      [46376, null, null, null, null, 25], // Sun 20 Dec
      [46377, null, null, null, null, 40], // Mon 21 Dec
      [46378, null, null, null, null, 30], // Tue 22 Dec
    ],
  });
  const boundaryTracker = buildTracker(
    parseWorkbook(boundaryWb, { fetchedAt: 'x', fileName: 'boundary.xlsx' }),
    '2026-12-22',
  );
  const weekBefore = boundaryTracker.weeks.find((w) => w.start === '2026-12-14')!;
  const weekCurrent = boundaryTracker.currentWeek;
  check(
    'Sunday 20 Dec counts in 14–20 Dec week (1/3 missed), Monday 21 Dec starts 21–27 Dec week (2/3 in progress)',
    weekBefore.strengthSessions.length === 1 &&
      weekBefore.strengthSessions[0].date === '2026-12-20' &&
      weekBefore.challengeStatus === 'missed' &&
      weekCurrent.start === '2026-12-21' &&
      weekCurrent.end === '2026-12-27' &&
      weekCurrent.strengthSessions.map((s) => s.date).join(',') === '2026-12-21,2026-12-22' &&
      weekCurrent.strengthMinutes === 70 &&
      weekCurrent.challengeStatus === 'in_progress',
    JSON.stringify({
      before: [weekBefore.start, weekBefore.strengthSessions.map((s) => s.date), weekBefore.challengeStatus],
      current: [weekCurrent.start, weekCurrent.strengthSessions.map((s) => s.date), weekCurrent.challengeStatus],
    }),
  );
  const oldCacheSnap = { ...strengthSnap, strengthSessions: undefined };
  check(
    'older cached snapshot without strengthSessions still builds (0/3 in progress)',
    buildTracker(oldCacheSnap, '2026-12-20').currentWeek.strengthSessions.length === 0 &&
      buildTracker(oldCacheSnap, '2026-12-20').currentWeek.challengeStatus === 'in_progress',
  );

  // A gap week with no meals or strength is Not started, unlike an unfinished active week (Missed)
  const gapWb = makeWorkbook({
    dailyTracker: [
      ['Protein & Calorie Tracker'],
      ['Show date', 46377, 'Calorie goal', 2000, 'Protein goal (g)', 115],
      [],
      ['Date', 'Meal', 'Dish (select)', 'Portions', 'Serving size', 'Calories', 'Protein (g)', 'Fibre (g)', 'Carbs (g)', 'Fat (g)'],
      [46377, 'Breakfast', 'Roti', 1, '1 piece', 110, 3, 2, 20, 3], // Mon 21 Dec
    ],
    dailySummary: [
      ['Date', 'Calories', 'Protein (g)', 'Weight (kg)', 'Waist (cm)', 'Strength (min)'],
      [46363, null, null, null, null, 30], // Mon 7 Dec (previous week: 1/3 missed)
      [46377, null, null, null, null, 40], // Mon 21 Dec (current week: 1/3 in progress)
    ],
  });
  const gapTracker = buildTracker(parseWorkbook(gapWb, { fetchedAt: 'x', fileName: 'gap.xlsx' }), '2026-12-22');
  const gapWeek = gapTracker.weeks.find((w) => w.start === '2026-12-14')!;
  check(
    'inactive past week with no meals or strength is Not started (gap week 0/3)',
    gapWeek.end === '2026-12-20' &&
      gapWeek.daysLogged === 0 &&
      gapWeek.strengthSessions.length === 0 &&
      gapWeek.challengeStatus === 'not_started',
    JSON.stringify({ end: gapWeek.end, status: gapWeek.challengeStatus }),
  );

  // Workout activity and steps come from Daily Summary, with the weekly goal from Weekly Summary
  const activityWb = makeWorkbook({
    dailySummary: [
      [
        'Date',
        'Calories',
        'Protein (g)',
        'Weight (kg)',
        'Waist (cm)',
        'Strength (min)',
        'Cardio (min)',
        'Steps',
        'Total burned (kcal)',
        'Active time (min)',
        'Workout duration (min)',
        'Workout calories (kcal)',
        'Avg heart rate (bpm)',
        'Activity calories (kcal)',
      ],
      [46370, null, null, null, null, 45, 10, 9353, 2242, 126, 55, 396, 137, 796], // Mon 14 Dec
      [46370, null, null, null, null, 50, null, null, null, null, 60, 400, null, null], // duplicate date
      [46371, null, null, null, null, null, null, 3570, null, 37, null, null, null, null], // Tue 15 Dec
      [46375, null, null, null, null, 0, null, 0, 0, 0, 0, 0, 0, 0], // all zero ignored
    ],
    weeklySummary: [
      ['Weekly challenge: strength sessions needed', '', 'Cardio challenge: steps per week', 70000],
      [46370, '', '', ''],
    ],
  });
  const activitySnap = parseWorkbook(activityWb, { fetchedAt: 'x', fileName: 'activity.xlsx' });
  check(
    'activity columns parse into per-date rows (duplicate date merged, all-zero row ignored)',
    activitySnap.activityDays?.length === 2 &&
      activitySnap.activityDays[0].date === '2026-12-14' &&
      activitySnap.activityDays[1].date === '2026-12-15',
    JSON.stringify(activitySnap.activityDays),
  );
  const act14 = activitySnap.activityDays?.[0];
  check(
    'duplicate activity date keeps largest value per field',
    act14?.strengthMin === 50 &&
      act14?.cardioMin === 10 &&
      act14?.steps === 9353 &&
      act14?.workoutDurationMin === 60 &&
      act14?.workoutCaloriesKcal === 400 &&
      act14?.avgHeartRateBpm === 137 &&
      act14?.activityCaloriesKcal === 796,
    JSON.stringify(act14),
  );
  check(
    'Weekly Summary steps goal parsed as 70,000 per week',
    activitySnap.goals.stepsPerWeek === 70000,
    String(activitySnap.goals.stepsPerWeek),
  );
  check(
    'strength sessions still derive from activity rows',
    activitySnap.strengthSessions?.length === 1 &&
      activitySnap.strengthSessions[0].date === '2026-12-14' &&
      activitySnap.strengthSessions[0].minutes === 50,
    JSON.stringify(activitySnap.strengthSessions),
  );
  const workoutWeek = buildWorkoutWeek(activitySnap, '2026-12-16');
  check(
    'workout week 14–20 Dec summarizes real steps and a strength session',
    workoutWeek.start === '2026-12-14' &&
      workoutWeek.end === '2026-12-20' &&
      workoutWeek.days.length === 7 &&
      workoutWeek.summary.totalSteps === 12923 &&
      workoutWeek.summary.weeklyStepGoal === 70000 &&
      workoutWeek.summary.dailyStepGoal === 10000 &&
      workoutWeek.summary.trackedStepDays === 2 &&
      workoutWeek.summary.sessionCount === 1 &&
      workoutWeek.summary.strengthDone === 1 &&
      workoutWeek.summary.strengthMinutes === 50 &&
      workoutWeek.summary.workoutMinutes === 60 &&
      workoutWeek.summary.workoutCalories === 400 &&
      workoutWeek.sessions[0].kind === 'mixed',
    JSON.stringify(workoutWeek.summary),
  );
  const oldActivityCacheSnap = { ...activitySnap, activityDays: undefined };
  check(
    'older cached snapshot without activityDays builds an empty workout week',
    buildWorkoutWeek(oldActivityCacheSnap, '2026-12-16').sessions.length === 0 &&
      buildWorkoutWeek(oldActivityCacheSnap, '2026-12-16').summary.totalSteps === 0,
  );

  // Broken Day Cards formulas are reported as a warning, not a parse failure
  const brokenCardsSnap = parseWorkbook(
    makeWorkbook({ dayCards: [[{ t: 'e', v: 0x17, f: '#REF!A1' }]] }),
    { fetchedAt: 'x' },
  );
  check(
    'broken Day Cards formulas emit broken_day_cards warning',
    brokenCardsSnap.warnings.some((w) => w.code === 'broken_day_cards'),
    JSON.stringify(brokenCardsSnap.warnings.map((w) => w.code)),
  );

  // Missing dish header
  let headerErr: unknown = null;
  try {
    parseWorkbook(
      makeWorkbook({
        dishMaster: [
          ['Dish', 'Category', 'Serving', 'Calories (kcal)', 'Protein (g)', 'Fibre (g)', 'Carbs (g)'],
          ['Roti', 'Breads', '1 piece', 110, 3, 2, 20],
        ],
      }),
      { fetchedAt: 'x' },
    );
  } catch (e) {
    headerErr = e;
  }
  check('missing Fat (g) header throws SyncError', headerErr instanceof SyncError && /Fat/i.test((headerErr as Error).message), String((headerErr as Error)?.message));

  // Missing required tab
  let tabErr: unknown = null;
  try {
    parseWorkbook(makeWorkbook({ omit: ['BMR'] }), { fetchedAt: 'x' });
  } catch (e) {
    tabErr = e;
  }
  check('missing BMR tab throws SyncError', tabErr instanceof SyncError && /BMR/.test((tabErr as Error).message));

  // Not a workbook
  let fileErr: unknown = null;
  try {
    parseWorkbook(Buffer.from('<html>login</html>'), { fetchedAt: 'x' });
  } catch (e) {
    fileErr = e;
  }
  check('non-xlsx bytes throw SyncError', fileErr instanceof SyncError);
}

async function main(): Promise<void> {
  loadEnvLocal();
  const args = process.argv.slice(2);
  const live = args.includes('--live');
  const pathArg = args.find((a) => !a.startsWith('--')) ?? process.env.FIXTURE_XLSX;

  if (live) {
    console.log('Fetching live workbook via downloadWorkbook(SHARE_URL)…');
    const share = process.env.SHARE_URL;
    if (!share) throw new Error('SHARE_URL is not set (env or .env.local).');
    const t0 = Date.now();
    const dl = await downloadWorkbook(share);
    console.log(`Downloaded ${dl.buffer.length} bytes in ${Date.now() - t0} ms`);
    fixtureChecks(parseWorkbook(dl.buffer, { fetchedAt: new Date().toISOString(), fileName: dl.fileName }));
  } else if (pathArg) {
    const buffer = readFileSync(pathArg);
    fixtureChecks(parseWorkbook(buffer, { fetchedAt: new Date().toISOString(), fileName: 'Indian_Calorie_Protein_Tracker.xlsx' }));
  } else {
    console.log('No fixture path given (pass a path, set FIXTURE_XLSX, or use --live); running synthetic checks only.');
  }

  syntheticChecks();

  console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) FAILED.`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
