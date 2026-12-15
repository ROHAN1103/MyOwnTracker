// node tools/diff.js base.json new.json  : lists snapshots that differ, with context around the first difference.
const [a, b] = process.argv.slice(2).map(f => require(require('path').resolve(f)));
// The time button's tile is added by an async observer in the old code; it is inline now. Same final DOM.
const norm = s => String(s).replace(/(id="timebtn"[^>]*>)<span class="tile8"[^>]*>.*?<\/svg><\/span>/g, '$1').replace(/data-id="\d{13}[^"]*"/g, 'data-id="NEW"').replace(/"id":"\d{13}[^"]*"/g, '"id":"NEW"');
let bad = 0;
for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) {
  const x = norm(a[k]), y = norm(b[k]);
  if (x === y) continue; bad++;
  let i = 0; while (x[i] === y[i]) i++;
  console.log(`\n## ${k}  (len ${x.length} vs ${y.length}, first diff @${i})\n- ${x.slice(Math.max(0, i - 80), i + 160)}\n+ ${y.slice(Math.max(0, i - 80), i + 160)}`);
}
console.log(bad ? `\n${bad} differ` : 'all identical');
