const assert=require('node:assert/strict');
require('../app/src/main/assets/dates.js');
const {valid,plus,diff,moveMonth,lunar,festivals,next,prepare,occurrence,validateData,initial,terms}=require('../app/src/main/assets/model.js');
assert.equal(diff('2026-12-27','2027-01-01'),5);
assert.equal(diff('2024-02-28','2024-03-01'),2);
assert.equal(valid('2023-02-29'),false);
assert.equal(valid('2028-02-29'),true);
assert.equal(plus('2027-03-01',-1),'2027-02-28');
assert.equal(lunar('2027-02-06').text,'正月初一');
assert.equal(lunar('2025-07-25').text,'闰六月初一');
assert.equal(terms['2027-04-05'],'清明');
assert.equal(next(festivals.find(f=>f.title==='除夕'),'2026-12-27'),'2027-02-05');
assert.equal(next(prepare({date:'2026-02-17',repeat:'lunar'}),'2026-02-18'),'2027-02-06');
assert.equal(moveMonth('2028-01-31',1),'2028-02-29');
assert.equal(next({date:'2027-01-31',repeat:'month'},'2027-02-01'),'2027-02-28');
assert.equal(next({date:'2027-01-31',repeat:'month'},'2027-03-01'),'2027-03-31');
assert.equal(next({date:'2024-02-29',repeat:'year'},'2027-01-01'),'2027-02-28');
assert.equal(next({date:'2024-02-29',repeat:'year'},'2028-02-01'),'2028-02-29');
assert.equal(next({date:'2027-01-04',repeat:'week'},'2027-01-05'),'2027-01-11');
assert.equal(occurrence({date:'2026-12-25',repeat:'none'},'2026-12-27').days,-2);
assert.deepEqual(validateData(initial()),initial());
assert.throws(()=>validateData({...initial(),items:[{title:'X',id:'e1',type:'day',repeat:'month',date:'2026-02-29'}]}));
for(let i=1;i<ephemeris.months.length;i++){
 let [date,y,m,days]=ephemeris.months[i-1];
 assert.equal(plus(date,days),ephemeris.months[i][0]);
 assert.equal(lunar(date).d,1);
}
console.log('Calendar, repeat, validation and '+ephemeris.months.length+' lunar months passed.');
