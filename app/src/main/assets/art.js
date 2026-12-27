'use strict';
const strokes={
 habit:'M21 12a9 9 0 1 1-9-9m9 0-9 9m5-8v3h3M16 12a4 4 0 1 1-4-4',
 down:'m6 9 6 6 6-6',
 night:'M20.7 14.2a9 9 0 0 1-10.9-11 9 9 0 1 0 10.9 11Z',
 autoMode:'M5 4h14q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V6q0-2 2-2ZM9 21h6M12 18v3',
 gallery:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2ZM3 17l6-6 4 4 3-3 5 5M16 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0Z',
 home:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5',
 day:'M12 21S3 16 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 7-9 12-9 12Z',
 calendar:'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4m10-4v4M3 10h18M8 14h1m3 0h1m3 0h.1M8 17h1m3 0h1',
 task:'M20 12v6a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h9M8 11l4 4 9-10',
 settings:'M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0ZM4 21v-1a7 6 0 0 1 7-6h2a7 6 0 0 1 7 6v1Z',
 search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0Zm-2 5.5 5 5',
 bell:'M4 17h16l-2-4V9a6 6 0 0 0-12 0v4l-2 4ZM10 21h4M12 2v1',
 plus:'M4 12h16M12 4v16',close:'M6 6l12 12M6 18 18 6',right:'m9 5 7 7-7 7',left:'m15 5-7 7 7 7',check:'m4 12 5 5L20 6',
 sort:'M4 6h16M4 12h11M4 18h6',repeat:'m15 2 4 4-4 4M19 6H8a5 5 0 0 0-5 5m6 11-4-4 4-4m-4 4h11a5 5 0 0 0 5-5',
 pin:'m15 3 6 6-3 1-4 4-1 5-8-8 5-1 4-4Z M9 15l-6 6',clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM12 7v5l3 2',
 calc:'M5 3h14v18H5ZM8 7h8M8 11h.3m3.7 0h.3m3.7 0h.3M8 15h.3m3.7 0h.3m3.7 0h.3M8 18h.3m3.7 0h.3m3.7 0h.3',
 share:'M12 15V2m-5 5 5-5 5 5M5 10H3v11h18V10h-2',save:'M12 3v12l-5-5m5 5 5-5M4 15v6h16v-6',edit:'M4 16 17 3l4 4-13 13-5 1Zm10-10 4 4M13 21h8',
 trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v7m4-7v7',grid:'M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3Zm11 0h7v7h-7Z',
 sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0ZM12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',map:'M12 22S4 14 4 10a8 8 0 0 1 16 0c0 4-8 12-8 12ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z'
};
const ic=(name,size=22)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${strokes[name]}"/></svg>`;
const symbols={
 spark:'<path fill="#ff9a32" d="M8 40 17 15l16 16Z"/><path fill="#ff5966" d="m12 28 3-7 12 12-7 3ZM8 40l2-7 5 5Z"/><ellipse fill="#ac354e" cx="25" cy="23" rx="4" ry="11" transform="rotate(-45 25 23)"/><path fill="none" stroke="#fe6c36" stroke-width="3" d="M23 21Q35 9 26 6M28 25q11-8 14 0"/><path fill="#ffbd19" d="m37 4 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/><circle fill="#695ff8" cx="14" cy="10" r="3"/><circle fill="#25b6db" cx="37" cy="33" r="3"/>',
 heart:'<path fill="#ff5079" d="M24 41C-12 18 13 0 24 14 36 0 60 18 24 41"/><path fill="#ff93a1" d="M9 24Q5 11 19 13Z"/>',
 lantern:'<path stroke="#e04430" stroke-width="3" d="M24 2v7m0 23v12m-3-7v6m6-6v6"/><rect x="16" y="6" width="16" height="31" rx="3" fill="#f9b028"/><rect x="7" y="10" width="34" height="23" rx="11" fill="#ff504c"/><ellipse cx="24" cy="21" rx="10" ry="11" fill="none" stroke="#b72c32" stroke-width="2"/><path fill="#ffce66" d="m24 14 6 7-6 7-6-7Z"/>',
 packet:'<g transform="rotate(12 24 24)"><rect x="10" y="6" width="28" height="36" rx="5" fill="#ff4846"/><path fill="#cf2b32" d="M10 12q14 15 28 0v4q-14 16-28 0Z"/><circle cx="24" cy="21" r="7" fill="#ffcf58"/><path fill="#e88a24" d="m24 17 4 4-4 4-4-4Z"/></g>',
 bowl:'<ellipse cx="24" cy="22" rx="19" ry="7" fill="#d73a3f"/><g fill="#fff9de" stroke="#edb668" stroke-width="1.5"><circle cx="15" cy="20" r="6"/><circle cx="26" cy="16" r="7"/><circle cx="34" cy="21" r="6"/><circle cx="22" cy="23" r="6"/></g><path fill="#f7605c" d="M5 21q19 9 38 0-2 17-19 17T5 21"/><path d="M17 39h14" stroke="#cd3734" stroke-width="4"/><path d="M13 29q2 4 7 4" fill="none" stroke="#ffbb83" stroke-width="3"/>',
 gift:'<rect x="9" y="19" width="30" height="22" rx="3" fill="#f95776"/><path d="M24 16Q9 17 13 9t11 7q14 0 11-7t-11 7" fill="none" stroke="#ff9e26" stroke-width="4"/><rect x="6" y="15" width="36" height="10" rx="2" fill="#ff8492"/><path d="M24 15v26" stroke="#ffe078" stroke-width="6"/>',
 cake:'<path stroke="#ef7368" stroke-width="3" d="M15 20v-8m9 8V9m9 11v-8"/><path fill="#ffaf24" d="m15 5 3 6h-6Zm9-3 3 6h-6Zm9 3 3 6h-6Z"/><rect x="6" y="19" width="36" height="21" rx="4" fill="#ff8f93"/><path fill="#ff5479" d="M6 29q5 7 9 0 4 7 9 0 5 7 9 0 5 7 9 0v-6q0-5-6-5H12q-6 0-6 5Z"/>',
 moon:'<circle cx="24" cy="23" r="17" fill="#ffbe3d"/><path fill="#fff0ac" d="M25 6Q8 29 40 29A17 17 0 0 1 25 6Z"/><path fill="#ee873e" d="m34 9 2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>',
 leaf:'<path fill="#22b982" d="M9 38Q1 7 41 7 41 42 9 38Z"/><path d="M7 41 33 16" stroke="#127b57" stroke-width="3"/>',
 flower:Array.from({length:5},(_,i)=>`<circle transform="rotate(${72*i} 24 24)" cx="24" cy="13" r="8.5" fill="#ff7999"/>`).join('')+'<circle cx="24" cy="24" r="6" fill="#ffd665"/>',
 case:'<rect x="17" y="8" width="14" height="12" rx="3" fill="none" stroke="#3768b8" stroke-width="4"/><rect x="5" y="14" width="38" height="26" rx="5" fill="#477ae1"/><rect x="5" y="14" width="38" height="15" rx="5" fill="#70a6ff"/><rect x="21" y="25" width="6" height="7" rx="1" fill="#ffd75c"/>',
 book:'<path fill="#8058e7" d="M5 10q10-3 19 3 9-6 19-3v29q-10-3-19 2-9-5-19-2Z"/><path fill="#bc9bff" d="M24 13q-10-6-19-3v26q10-3 19 3Z"/>',
 plane:'<path fill="#18a4db" d="M3 21 44 5 29 44l-8-15Z"/><path fill="#85d5ff" d="M44 5 16 26l5 13 1-10Z"/>',
 flag:'<path stroke="#4d62a7" stroke-width="4" d="M11 6v36"/><path fill="#587bff" d="M13 7q8-4 15 0t13 0l-4 9 4 9q-6 4-13 0t-15 0Z"/>'
};
function sticker(e){
 let k=e.icon||['flag','cake','heart','case','book','plane','spark'][cats.indexOf(e.category)]||'flag';
 let c=({spark:'#ffad37',lantern:'#fa5144',packet:'#ff624b',bowl:'#f78d44',heart:'#ff588a',leaf:'#20b486',moon:'#ffb84d',flower:'#ff669a',gift:'#fc6d76',cake:'#ff7491',book:'#9069f1'})[k]||'#578bff';
 return `<span class="sticker" style="background:${c}20"><svg viewBox="0 0 48 48" width="34" height="34" stroke-linecap="round">${symbols[k]}</svg></span>`
}
