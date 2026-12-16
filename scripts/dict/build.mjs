// Section F: merge dictionary data (meanings / synonyms / related / homonyms) into words.json and reading-words.json.
// The main meaning is always the word's existing `translation` + `example`, so old code keeps working.
import fs from 'node:fs';
const POS=new Set(['n','v','adj','adv','prep','phr','expr','pron','conj','num','det','int','name']);
function parse(file){const out=new Map();for(const line of fs.readFileSync(new URL(file,import.meta.url),'utf8').split('\n')){if(!line.trim()||line.startsWith('#'))continue;const [id,pos,extra='',syn='',rel='',hom='']=line.split('|');if(!POS.has(pos))throw new Error(`${id}: bad pos ${pos}`);
 const list=s=>s.split(';;').map(x=>x.trim()).filter(Boolean);
 const meanings=list(extra).map(m=>{const [p,translation,example]=m.split('~');if(!POS.has(p)||!translation)throw new Error(`${id}: bad meaning ${m}`);return {translation,partOfSpeech:p,...(example?{example}:{})}});
 const homonyms=list(hom).map(h=>{const [word,note]=h.split('~');if(!note)throw new Error(`${id}: homonym needs word~note`);return {word,note}});
 const fields=line.split('|').length;if(fields!==6)throw new Error(`${id}: expected 6 fields, got ${fields}`);
 out.set(id,{pos,meanings,synonyms:syn.split(',').map(s=>s.trim()).filter(Boolean),related:rel.split(',').map(s=>s.trim()).filter(Boolean),homonyms})}return out}
function merge(jsonFile,dataFile,idOf){const p=new URL(jsonFile,import.meta.url);const words=JSON.parse(fs.readFileSync(p,'utf8'));const data=parse(dataFile);let n=0;
 for(const w of words){const d=data.get(idOf(w));if(!d)continue;w.meanings=[{translation:w.translation,partOfSpeech:d.pos,example:w.example},...d.meanings];if(d.synonyms.length)w.synonyms=d.synonyms;else delete w.synonyms;if(d.related.length)w.related=d.related;else delete w.related;if(d.homonyms.length)w.homonyms=d.homonyms;else delete w.homonyms;n++}
 const missing=[...data.keys()].filter(k=>!words.some(w=>idOf(w)===k));if(missing.length)console.log(`${dataFile}: not in this list (skipped): ${missing.join(', ')}`);
 fs.writeFileSync(p,JSON.stringify(words,null,2)+'\n');console.log(jsonFile,`${n}/${words.length}`)}
merge('../../src/content/words.json','./words.txt',w=>w.id.slice(1));
if(fs.existsSync(new URL('./reading-words.txt',import.meta.url)))merge('../../src/content/reading-words.json','./reading-words.txt',w=>w.word);
