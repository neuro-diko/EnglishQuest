// Section F: obvious mistranslations in reading-words.json (main translation must fit the reading text).
import fs from 'node:fs';
const p=new URL('../../src/content/reading-words.json',import.meta.url);const w=JSON.parse(fs.readFileSync(p,'utf8'));
const FIX={lasted:'длился',changes:'изменения',exercises:'упражнения',been:'был (третья форма be)',used:'использовал; used to — раньше (делал)',"nina's":'Нины',"building's":'здания',"child's":'ребёнка',"partner's":'партнёра',by:'с помощью, путём (by + -ing); кем-то; к (сроку)'};
const before={};for(const x of w)if(FIX[x.word]){before[x.word]=x.translation;x.translation=FIX[x.word];if(x.meanings)x.meanings[0].translation=FIX[x.word]}
fs.writeFileSync(p,JSON.stringify(w,null,2)+'\n');console.log(before);
