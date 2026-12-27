const {LunarYear,Solar}=require('./lunar/lunar.js')
const fs=require('fs')
const months=[], terms={}
for(let year=1900;year<=2101;year++){
  for(let m of LunarYear.fromYear(year).getMonths()){
    if(m.getYear()===year)months.push([Solar.fromJulianDay(m.getFirstJulianDay()).toYmd(),year,m.getMonth(),m.getDayCount()])
  }
  for(let [name,solar] of Object.entries(Solar.fromYmd(year,5,1).getLunar().getJieQiTable())){
    if(solar.getYear()===year)terms[solar.toYmd()]=name==='DONG_ZHI'?'冬至':name
  }
}
fs.writeFileSync('app/src/main/assets/dates.js','// Generated with lunar-javascript 1.7.7 (MIT) by tools/dates.js\nglobalThis.ephemeris='+JSON.stringify({months,terms})+';\n')
