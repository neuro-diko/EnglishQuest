// Section E: builds B2 topics in grammar.json format from compact data files (scripts/b2/*.data.mjs).
// Per topic: 10 sentences → 10 base items (even = choice, odd = gap) + 10 derived items
// (translate, order, error, dictation, speaking, repeated) = 20 exercises. Idempotent: replaces topics by id.
import fs from 'node:fs';
const p=new URL('../../src/content/grammar.json',import.meta.url);
const files=fs.readdirSync(new URL('.',import.meta.url)).filter(f=>f.endsWith('.data.mjs')).sort();
const DERIVED=['translate','order','error','dictation','speaking'];
function build(t){
 if(t.items.length!==10)throw new Error(t.id+': need 10 sentences');
 const exercises=[];
 t.items.forEach((s,i)=>{
  const type=i%2===0?'choice':'gap';
  const base={id:`${t.id}-${i}-gap`,topic:t.id,type,prompt:s.prompt,answer:s.answer,options:[s.answer[0],s.wrong],explanation:`${s.en} — ${s.ru}`,why:s.why};
  if(type==='choice')base.wrongExplanations={[s.wrong]:s.wrongWhy};
  if(type==='gap'&&!/____\s*\(/.test(s.prompt))throw new Error(s.prompt+': gap needs a hint');
  exercises.push(base);
  const kind=DERIVED[i%5];const en=s.en2??s.en,ru=s.ru2??s.ru;
  const d={id:`${t.id}-${i}-${kind}`,topic:t.id,type:kind,prompt:'',answer:[en],audio:'',options:[],explanation:`${en} — ${ru}`,translation:ru,text:'',why:s.why2??s.why};
  if(kind==='translate'){d.prompt=ru;d.answer=[en,...(s.alts??[])];d.explanation=`Перевод: ${en}`}
  if(kind==='order'){d.prompt='Собери предложение';d.options=en.split(' ')}
  if(kind==='error'){if(!s.err)throw new Error(t.id+'-'+i+': error item needs err');d.prompt=s.err}
  if(kind==='dictation'){d.prompt='Прослушай и запиши';d.audio=en}
  if(kind==='speaking'){d.prompt='Прочитай фразу вслух';d.audio=en;d.text=en}
  exercises.push(d);
 });
 const examples=t.items.map(s=>({en:s.en,ru:s.ru}));
 return {id:t.id,title:t.title,level:'B2',description:'20 упражнений · 10 минут',formula:t.formula,explanation:t.explanation,mistakes:t.mistakes,examples,exercises,formulaParts:t.parts,markers:t.markers,exceptions:t.exceptions,compareWith:t.compare};
}
const g=JSON.parse(fs.readFileSync(p,'utf8'));let n=0;
for(const f of files){const {topics}=await import(new URL(f,import.meta.url));for(const t of topics){const built=build(t);const i=g.findIndex(x=>x.id===t.id);if(i>=0)g[i]=built;else g.push(built);n++}}
fs.writeFileSync(p,JSON.stringify(g,null,2)+'\n');console.log('B2 topics',n);
