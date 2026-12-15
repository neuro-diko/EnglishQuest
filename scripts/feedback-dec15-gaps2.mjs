// Section B: bracket hints for the remaining gap items (Russian meaning/role hints, no give-away base forms).
import fs from 'node:fs';
const p=new URL('../src/content/grammar.json',import.meta.url);const g=JSON.parse(fs.readFileSync(p,'utf8'));
const H={
'quantity-1-gap':['(нисколько / мало — о количестве)'],'quantity-3-gap':['(вообще / много — о количестве)'],'quantity-5-gap':['(немного — когда предлагаешь)'],'quantity-9-gap':['(нисколько / мало — о количестве)'],
'articles-1-gap':['(артикль)'],'articles-3-gap':['(артикль)'],'articles-5-gap':['(артикль)'],'articles-7-gap':['(артикль)'],'articles-9-gap':['(артикль)'],
'perfect-7-gap':['(вспомогательный глагол)'],'perfect-9-gap':['(предлог: «с» какого-то момента)'],'perfect-past-1-gap':['(вспомогательный глагол)'],
'perfect-continuous-5-gap':['(предлог: «в течение» периода)'],'perfect-continuous-9-gap':['(вспомогательный глагол)'],
'used-to-3-gap':['(«раньше, по привычке» — 2 слова)'],'used-to-9-gap':['(«раньше, по привычке» — 2 слова)'],
'first-conditional-5-gap':['(союз: «если не»)'],
'relative-1-gap':['(относительное слово)'],'relative-3-gap':['(относительное слово)'],'relative-5-gap':['(относительное слово)'],'relative-7-gap':['(относительное слово)'],'relative-9-gap':['(относительное слово)',['where','in which']],
};
let n=0;for(const t of g)for(const e of t.exercises){const h=H[e.id];if(!h)continue;if(/\(.*\)/.test(e.prompt))continue;e.prompt=e.prompt.replace('____',`____ ${h[0]}`);if(h[1])e.answer=h[1];n++}
fs.writeFileSync(p,JSON.stringify(g,null,2)+'\n');console.log('hinted',n);
