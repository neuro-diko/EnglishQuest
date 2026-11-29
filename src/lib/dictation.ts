import {normalize} from './game';
export interface WordChange{kind:'same'|'missing'|'extra'|'replace';expected:string;given:string}
export function compareDictation(given:string,expected:string):WordChange[]{
 const a=normalize(expected).split(' ').filter(Boolean),b=normalize(given).split(' ').filter(Boolean);
 const dp=Array.from({length:a.length+1},()=>Array<number>(b.length+1).fill(0));
 for(let i=0;i<=a.length;i++)dp[i][0]=i;for(let j=0;j<=b.length;j++)dp[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+Number(a[i-1]!==b[j-1]));
 const out:WordChange[]=[];let i=a.length,j=b.length;
 while(i||j){if(i&&j&&dp[i][j]===dp[i-1][j-1]+Number(a[i-1]!==b[j-1])){out.unshift({kind:a[i-1]===b[j-1]?'same':'replace',expected:a[--i],given:b[--j]})}else if(i&&dp[i][j]===dp[i-1][j]+1){out.unshift({kind:'missing',expected:a[--i],given:''})}else{out.unshift({kind:'extra',expected:'',given:b[--j]})}}
 return out;
}
export function grammarHints(text:string):string[]{
 const hints:string[]=[];
 if(/\b(he|she|it)\s+(am|are)\b/i.test(text))hints.push('После he/she/it нужна форма is: he is cooking. Are используется с you/we/they, am — с I.');
 if(/\b(i|you|we|they|he|she|it)\s+(going|working|cooking|reading|studying|playing|watching|eating|listening|waiting|driving)\b/i.test(text))hints.push('Похоже, перед формой с -ing пропущен be: I am cooking, he is reading, they are working. Проверь время и подлежащее.');
 if(/\b(i|you|we|they)\s+(?:is|was)\b/i.test(text)){if(/\b(i|you|we|they)\s+is\b/i.test(text))hints.push('С I используй am, с you/we/they — are. Is подходит для he/she/it.');if(/\b(you|we|they)\s+was\b/i.test(text))hints.push('В прошедшем времени с you/we/they используй were, а с I/he/she/it — was.')}
 if(/\b(he|she|it)\s+(go|work|like|live|want|need|play|study)\b/i.test(text))hints.push('В Present Simple после he/she/it у смыслового глагола обычно -s: she works, he goes.');
 if(/\b(did|didn't|did not)\s+(went|saw|bought|made|took|worked|played)\b/i.test(text))hints.push('После did/did not нужна начальная форма: did go, did not buy. Прошедшее время уже выражено словом did.');
 if(/\b(can|could|must|should|will)\s+to\b/i.test(text))hints.push('После can/could/must/should/will ставь глагол без to: can speak, should study.');
 if(/\b(am|is|are)\s+(work|go|study|play|watch|cook|read|write|eat|listen|learn|sleep|wait|drive)\b/i.test(text))hints.push('Для действия сейчас используй am/is/are + глагол с -ing: I am working. Для привычки: I work.');
 if(/\ba\s+[aeiou][a-z]*\b/i.test(text)&&! /\ba\s+(university|unicorn|uniform|user|european|one)\b/i.test(text))hints.push('Проверь артикль a/an: перед гласным звуком обычно an, например an apple. Выбор зависит от звука, а не буквы.');
 if(/\b(much)\s+(people|books|friends|days|cars)\b/i.test(text))hints.push('С исчисляемыми существительными во множественном числе используй many: many books, many people.');
 return hints;
}
export function dictationExplanation(change:WordChange){
 if(change.kind==='missing'&&['am','is','are','was','were'].includes(change.expected))return 'Здесь пропущен be. В Continuous нужна связка am/is/are (в прошлом was/were) перед формой с -ing.';
 if(change.kind==='missing')return ['a','an','the'].includes(change.expected)?'Пропущен артикль. Он помогает понять, о каком предмете идёт речь.':`В записи есть слово «${change.expected}»: добавь его, чтобы сохранить смысл.`;
 if(change.kind==='extra')return `В записи нет «${change.given}». В диктанте нужно передать именно услышанную фразу.`;
 const {given:g,expected:e}=change;
 if(e===g+'s'||e===g+'es')return 'Проверь окончание: -s/-es может обозначать множественное число или форму he/she/it в Present Simple. Сверь подлежащее и образец.';
 if(e===g+'ed'||e===g+'d')return 'Здесь форма прошедшего времени правильного глагола: основа + -ed (после e добавляется -d).';
 if(['am','is','are','was','were'].includes(e))return 'Форма be зависит от подлежащего и времени: I am; he/she/it is; you/we/they are; в прошлом was/were.';
 if(['have','has','had'].includes(e))return 'Проверь форму have: I/you/we/they have, he/she/it has; в прошедшем — had. Перед третьей формой глагола это часть Perfect.';
 if(e.endsWith('ing')&&!g.endsWith('ing'))return 'В образце форма с -ing. После be она обозначает длительное действие; после некоторых глаголов и предлогов используется герундий.';
 if(['in','on','at','to','for','from','with','by'].includes(e))return `Нужен предлог «${e}». Предлоги лучше запоминать вместе с выражением из образца.`;
 return `Вместо «${g}» в записи «${e}». Сравни написание и прослушай этот участок ещё раз; несовпадение само по себе не всегда является грамматической ошибкой.`;
}
