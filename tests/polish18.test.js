// 18-D 경지 돌파 연출용 규칙
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { realmsCrossed, REALM_PERKS, REALMS, STAT_INFO } from '../src/core/stats.js';

test('realmsCrossed: 새로 넘은 경지만, 한 번에 여럿도', () => {
  assert.deepEqual(realmsCrossed({ body: 18 }, { body: 22 }), [{ key: 'body', realm: 20, perk: REALM_PERKS.body[20] }]);
  assert.deepEqual(realmsCrossed({ body: 22 }, { body: 30 }), []);
  assert.deepEqual(realmsCrossed({ qi: 19, power: 34 }, { qi: 36, power: 35 }).map((g) => `${g.key}${g.realm}`), ['qi20', 'qi35', 'power35']);
});

test('경지마다 얻는 것 글이 다 있음', () => {
  for (const k of Object.keys(STAT_INFO)) for (const r of REALMS) assert.ok(REALM_PERKS[k][r], `${k} ${r}`);
});
