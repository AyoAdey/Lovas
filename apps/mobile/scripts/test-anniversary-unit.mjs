import assert from 'node:assert/strict';
import {anniversaryInfo,validStartDate} from '../src/anniversary.ts';
assert.deepEqual(anniversaryInfo('2020-02-29',new Date(2025,1,28,12)),{together:1826,days:0,next:'2025-02-28'});
assert.equal(anniversaryInfo('2020-02-29',new Date(2025,2,1,12)).next,'2026-02-28');
assert.equal(anniversaryInfo('2021-04-10',new Date(2025,3,9,12)).days,1);
assert.equal(validStartDate('2021-02-29',new Date(2025,3,10)),false);
assert.equal(validStartDate('2026-01-01',new Date(2025,3,10)),false);
console.log('PASS: date validity, local calendar and leap anniversaries');
