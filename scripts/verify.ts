import { readFileSync, existsSync } from 'node:fs';
import * as XLSX from 'xlsx';
import { buildTracker, macroSplit, proteinDensity } from '../lib/derive';
import { downloadWorkbook } from '../lib/onedrive';
import { parseWorkbook, SyncError } from '../lib/parseWorkbook';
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
  return XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }) as Buffer;
}

function fixtureChecks(snapshot: Snapshot): void {
  console.log('\nReal workbook fixture');
  check('104 dishes', snapshot.dishes.length === 104, `got ${snapshot.dishes.length}`);
  check('58 log entries', snapshot.logEntries.length === 58, `got ${snapshot.logEntries.length}`);
  check('goals 2000 kcal / 115 g', snapshot.goals.calories === 2000 && snapshot.goals.protein === 115);
  check('required tabs listed', ['Dish Master', 'Daily Tracker', 'Daily Summary', 'BMR'].every((t) => snapshot.source.tabs.includes(t)));

  const tracker = buildTracker(snapshot, '2026-12-19');
  check('range 2026-12-16 → 2026-12-19', tracker.rangeStart === '2026-12-16' && tracker.rangeEnd === '2026-12-19', `${tracker.rangeStart} → ${tracker.rangeEnd}`);
  check('4 logged days', tracker.loggedDays.length === 4, `got ${tracker.loggedDays.length}`);

  const d16 = tracker.dayByDate.get('2026-12-16')!;
  const d17 = tracker.dayByDate.get('2026-12-17')!;
  const d18 = tracker.dayByDate.get('2026-12-18')!;
  const d19 = tracker.dayByDate.get('2026-12-19')!;
  check('16th total 1672.5 kcal / 73.8 g P', approx(d16.totals.kcal, 1672.5) && approx(d16.totals.protein, 73.8), `${d16.totals.kcal} / ${d16.totals.protein}`);
  check('17th total 1895.966… kcal / 86.84 g P', approx(d17.totals.kcal, 1895.9666666666667, 1e-6) && approx(d17.totals.protein, 86.84), `${d17.totals.kcal} / ${d17.totals.protein}`);
  check('18th total 1717.44 kcal / 103.984 g P', approx(d18.totals.kcal, 1717.44) && approx(d18.totals.protein, 103.984), `${d18.totals.kcal} / ${d18.totals.protein}`);
  check('19th total 1696.916… kcal / 123.675 g P', approx(d19.totals.kcal, 1696.9166666666667, 1e-6) && approx(d19.totals.protein, 123.675), `${d19.totals.kcal} / ${d19.totals.protein}`);
  check('16th fibre 24.5 / carbs 236.5 / fat 47.25', approx(d16.totals.fibre, 24.5) && approx(d16.totals.carbs, 236.5) && approx(d16.totals.fat, 47.25), `${d16.totals.fibre}/${d16.totals.carbs}/${d16.totals.fat}`);
  check('16–18th calorie status on_target', [d16, d17, d18].every((d) => d.calorieStatus === 'on_target'));
  check('16–18th protein status short', [d16, d17, d18].every((d) => d.proteinStatus === 'short'));
  check('19th (today) logged: calories in_progress, protein target_hit', d19.logged && d19.calorieStatus === 'in_progress' && d19.proteinStatus === 'target_hit', `${d19.calorieStatus}/${d19.proteinStatus}`);
  check('16th has weight 74 kg', d16.weightKg === 74 && d16.waistCm == null);
  check('17th has no weight', d17.weightKg == null);

  const w = tracker.weeks.find((x) => x.start === '2026-12-14')!;
  check('week of 14 Dec exists, is current week', !!w && w.isCurrentWeek && w.end === '2026-12-20');
  check('week days logged 4', w.daysLogged === 4);
  check('week avg kcal 1745.7058', approx(w.avgKcal, 1745.7058333333333, 1e-6), String(w.avgKcal));
  check('week avg protein 97.07475', approx(w.avgProtein, 97.07475, 1e-6), String(w.avgProtein));
  check('week avg fibre 24.8168', approx(w.avgFibre, 24.816833333333335, 1e-6), String(w.avgFibre));
  check('week avg carbs 215.4909', approx(w.avgCarbs, 215.49091666666665, 1e-6), String(w.avgCarbs));
  check('week avg fat 55.3657', approx(w.avgFat, 55.36566666666666, 1e-6), String(w.avgFat));
  check('week avg weight 74', approx(w.avgWeightKg, 74));
  check('week avg waist null', w.avgWaistCm == null);
  check('week calorie target days 3 (today in progress not counted)', w.calorieTargetDays === 3, String(w.calorieTargetDays));
  check('week protein target days 1 (today hit target)', w.proteinTargetDays === 1, String(w.proteinTargetDays));

  check('latest weight 74 on 2026-12-16', snapshot.profile.weightKg === 74 && snapshot.profile.weightDate === '2026-12-16');
  check('height 171, age 34, male, activity 1.55', snapshot.profile.heightCm === 171 && snapshot.profile.ageYears === 34 && snapshot.profile.sex === 'Male' && snapshot.profile.activityFactor === 1.55);
  check('BMR 1643.75', approx(snapshot.profile.bmr, 1643.75));
  check('TDEE 2547.8125', approx(snapshot.profile.tdee, 2547.8125));
  check('energy balance -547.8125', approx(snapshot.profile.energyBalance, -547.8125));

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
  check('trend weight has one point (16 Dec, 74)', tracker.weights.length === 1 && tracker.weights[0].date === '2026-12-16' && tracker.weights[0].value === 74);
  check('trend waist has zero points', tracker.waists.length === 0);
  check('intake series has 4 logged points', tracker.intake.length === 4);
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
  check('latest weight 71 kg on 17 Dec used for BMR', snap.profile.weightKg === 71 && snap.profile.weightDate === '2026-12-17');
  const tracker = buildTracker(snap, '2026-12-19');
  const day16 = tracker.dayByDate.get('2026-12-16')!;
  check('meals ordered Breakfast → Lunch → Brunch (unknown trailing)', day16.meals.map((m) => m.meal).join(',') === 'Breakfast,Lunch,Brunch');
  check('day 16 total includes fallback: 220 + 300 + 110 = 630', approx(day16.totals.kcal, 630));
  check('waist-only day (17 Dec) is not a logged day but keeps metrics', !tracker.dayByDate.get('2026-12-17')!.logged && tracker.dayByDate.get('2026-12-17')!.waistCm === 79);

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
