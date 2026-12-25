import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';

it('counts the P19 comparison and rule recheck as one session with all recorded efforts', () => {
  const stats = JSON.parse(execFileSync(process.execPath, ['scripts/pack-stats.mjs'], {
    encoding: 'utf8',
  }));
  const effort = 'Medium + High + UNKNOWN';
  expect(stats.effortCounts[effort]).toBeGreaterThanOrEqual(1);
  expect(stats.modelEffortCounts['gpt-6.2-sol / ' + effort]).toBeGreaterThanOrEqual(1);
  expect(Object.values<number>(stats.effortCounts).reduce((sum, n) => sum + n, 0)).toBe(stats.sessions);
});
