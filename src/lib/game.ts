import type {CardState,Quest} from '../types';
export function localDate(date=new Date()){return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`}
export function shiftDate(day:string,n:number){const d=new Date(day+'T12:00:00');d.setDate(d.getDate()+n);return localDate(d)}
/** Unify apostrophes/quotes, case, punctuation and spaces (no contraction expansion). */
export function clean(s:string){return s.toLowerCase().normalize('NFC').replace(/[’‘`´ʼ′]/g,"'").replace(/[“”„«»"]/g,'').replace(/[.!?,;:…]+/g,' ').replace(/\s+'(s|d|re|ve|ll|m)\b/g,"'$1").replace(/\s+/g,' ').trim()}
const NEG:[RegExp,string][]=[[/\bwon't\b/g,'will not'],[/\bshan't\b/g,'shall not'],[/\bcan't\b/g,'cannot'],[/\bcan not\b/g,'cannot'],[/\bain't\b/g,'am not'],[/\b(\w+)n't\b/g,'$1 not'],[/\bi'm\b/g,'i am'],[/\b(\w+)'re\b/g,'$1 are'],[/\b(\w+)'ve\b/g,'$1 have'],[/\b(\w+)'ll\b/g,'$1 will']];
/** Canonical single form: unambiguous contractions expanded ('s → is, 'd → would for the canonical form). */
export function normalize(s:string){let r=clean(s);for(const [re,to] of NEG)r=r.replace(re,to);return r.replace(/\b(he|she|it|that|there|here|what|who|where|how|when|why|this|everyone|nobody|somebody|someone|everything|nothing|something)'s\b/g,'$1 is').replace(/\b(\w+)'d\b/g,'$1 would').replace(/\s+/g,' ').trim()}
const S_WORDS='he|she|it|that|there|here|what|who|where|how|when|why|this|everyone|nobody|somebody|someone|everything|nothing|something';
/** Every reading of a string: ambiguous 's (is/has) and 'd (had/would) branch; capped to avoid blow-up. */
export function expansions(s:string):Set<string>{let r=clean(s);for(const [re,to] of NEG)r=r.replace(re,to);let out=[r];const branch=(re:RegExp,alts:string[])=>{const next:string[]=[];for(const x of out){const m=x.match(re);if(!m){next.push(x);continue}for(const a of alts)next.push(x.replace(re,(_,w)=>w+' '+a))}out=next.slice(0,64)};for(let i=0;i<6;i++){branch(new RegExp(`\\b(${S_WORDS})'s\\b`),['is','has']);branch(/\b(\w+)'d\b/,['had','would'])}
 // a bare contraction typed into a gap: "'s cooking", "'d left"
 out=out.flatMap(x=>x.startsWith("'s ")?['is'+x.slice(2),'has'+x.slice(2)]:x.startsWith("'d ")?['had'+x.slice(2),'would'+x.slice(2)]:x.startsWith("'re ")?['are'+x.slice(3)]:x.startsWith("'ve ")?['have'+x.slice(3)]:x.startsWith("'ll ")?['will'+x.slice(3)]:x.startsWith("'m ")?['am'+x.slice(2)]:[x]);
 return new Set(out.map(x=>x.replace(/\s+/g,' ').trim()))}
const meet=(a:Set<string>,b:Set<string>)=>[...a].some(x=>b.has(x));
/** Case/space/punctuation/apostrophe-insensitive comparison that accepts contracted and full forms. */
export function correct(input:string,answers:string[]){if(!input.trim())return false;const given=expansions(input);return answers.some(a=>meet(expansions(a),given))}
/** Remove the bracket hint and the gap: "He ____ (cook) dinner." → ["He", "dinner."] */
export function gapParts(prompt:string){const p=prompt.replace(/(____)\s*\([^)]*\)/,'$1');const [before,after='']=p.split('____');return [before,after]}
/**
 * Gap answers are also compared as whole sentences, so "'s cooking", "he's cooking" (subject repeated)
 * and "is cooking" all pass for "He ____ (cook) dinner".
 */
export function checkGap(prompt:string,input:string,answers:string[]){if(correct(input,answers))return true;if(!prompt.includes('____')||!input.trim())return false;const [before,after]=gapParts(prompt);const sentence=(x:string)=>expansions(`${before} ${x} ${after}`);const given=[sentence(input)];const prev=clean(before).split(' ').filter(Boolean);const typed=clean(input);for(let k=1;k<=Math.min(2,prev.length);k++){const tail=prev.slice(-k).join(' ');if(typed.startsWith(tail+' ')||typed.startsWith(tail+"'"))given.push(expansions(`${prev.slice(0,-k).join(' ')} ${typed} ${after}`))}return answers.some(a=>{const want=sentence(a);return given.some(g=>meet(g,want))})}
export function checkAnswer(item:{type:string;prompt:string;answer:string[]},input:string){return item.type==='gap'?checkGap(item.prompt,input,item.answer):correct(input,item.answer)}
export const levelThreshold=(level:number)=>Math.round(100*(level-1)**1.5);
export function gameLevel(xp:number){let level=1;while(xp>=levelThreshold(level+1))level++;return level}
export function sm2(prev:CardState|undefined,grade:number,today=localDate()):CardState{const p=prev??{repetitions:0,interval:0,ease:2.5,due:today,learned:false};const q=[1,3,4,5][grade];const ease=Math.max(1.3,p.ease+0.1-(5-q)*(0.08+(5-q)*0.02));const repetitions=q<3?0:p.repetitions+1;const interval=q<3?1:repetitions===1?1:repetitions===2?6:Math.round(p.interval*ease);return {repetitions,interval,ease,due:shiftDate(today,interval),learned:repetitions>=3}}
export function weekKey(day:string){const d=new Date(day+'T12:00:00');d.setDate(d.getDate()-((d.getDay()+6)%7));return localDate(d)}
export function updateStreak(last:string|null,streak:number,today:string,freezeWeek:string|null){if(last===today)return {streak,last,freezeWeek,frozen:false};if(!last)return {streak:1,last:today,freezeWeek,frozen:false};if(shiftDate(last,1)===today)return {streak:streak+1,last:today,freezeWeek,frozen:false};if(shiftDate(last,2)===today&&freezeWeek!==weekKey(today))return {streak:streak+1,last:today,freezeWeek:weekKey(today),frozen:true};return {streak:1,last:today,freezeWeek,frozen:false}}
/** Whole days since 1970-01-01 for a local date string (stable rotation key). */
export const dayIndex=(day:string)=>Math.round(Date.parse(day+'T12:00:00Z')/86400000);
export const QUESTS_PER_DAY=3;
/**
 * Exactly three daily quests (owner's request, 16.12.2026): words · one learning quest · one «extra».
 * Learning rotates theory → practice → listening; the extra slot alternates fixing mistakes (when there are any)
 * with verbs / mini-game / speaking and, for IELTS learners, a Cambridge book test. Deterministic per day.
 */
export function generateQuests(day:string,topic:string,weak:string,hasMistakes:boolean,newLimit=10,opts:{ielts?:boolean}={}):Quest[]{const common={progress:0,claimed:false};const n=dayIndex(day);
const vocab:Quest={id:day+'-review',type:'review',title:'Повтори 20 слов',target:20,xp:40,topic,...common};
const learning:Quest[]=[{id:day+'-theory',type:'theory',title:'Разберись с новой темой',target:1,xp:40,topic,...common},{id:day+'-practice',type:'practice',title:'Реши 10 упражнений · точность 80%',target:10,xp:50,topic:weak,...common},{id:day+'-listening',type:'listening',title:'Аудирование: 3 задания',target:3,xp:30,topic,...common}];
const extras:Quest[]=[{id:day+'-verbs',type:'verbs',title:'Неправильные глаголы: 10 верных форм',target:10,xp:40,topic,...common},{id:day+'-minigame',type:'minigame',title:'Мини-игры: 3 верных раунда',target:3,xp:30,topic,...common},{id:day+'-speaking',type:'speaking',title:'Произнеси 10 фраз',target:10,xp:40,topic:weak,...common},...(opts.ielts?[{id:day+'-book',type:'book' as const,title:'Отметь секцию теста Cambridge IELTS',target:1,xp:30,topic,...common}]:[])];
const extra=hasMistakes&&n%2===0?{id:day+'-mistakes',type:'mistakes' as const,title:'Исправь 5 старых ошибок',target:5,xp:40,topic:weak,...common}:extras[Math.floor(n/2)%extras.length];
void newLimit;return [vocab,learning[((n%3)+3)%3],extra]}
/** Old saves had 5 quests per day: keep the 3 with the most progress (claimed first), in their original order. */
export function trimQuests(quests:Quest[]):Quest[]{if(quests.length<=QUESTS_PER_DAY)return quests;const score=(q:Quest)=>(q.claimed?2:0)+q.progress/q.target;const keep=new Set(quests.map((q,i)=>({q,i})).sort((a,b)=>score(b.q)-score(a.q)||a.i-b.i).slice(0,QUESTS_PER_DAY).map(x=>x.i));return quests.filter((_,i)=>keep.has(i))}
export function similarity(expected:string,spoken:string){const a=normalize(expected).split(' '),b=normalize(spoken).split(' ');const dp=Array.from({length:a.length+1},()=>Array(b.length+1).fill(0));for(let i=0;i<=a.length;i++)dp[i][0]=i;for(let j=0;j<=b.length;j++)dp[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++)dp[i][j]=Math.min(dp[i-1][j]+1,dp[i][j-1]+1,dp[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return Math.max(0,Math.round((1-dp[a.length][b.length]/Math.max(a.length,b.length))*100))}
/**
 * Streak at risk: evening (from 18:00 local), there is a streak that today can still continue
 * (yesterday active, or the weekly freeze would cover a one-day gap) and today's minute goal is not met yet.
 * Returns the minutes left to the goal, or null when no reminder is due.
 */
export function streakRisk(now:Date,s:{streak:number;lastActive:string|null;freezeWeek:string|null;minutes:number;goal:number},fromHour=18):number|null{
 const today=localDate(now);if(now.getHours()<fromHour||s.streak<=0||!s.lastActive||s.lastActive===today||s.minutes>=s.goal)return null;
 const alive=shiftDate(s.lastActive,1)===today||shiftDate(s.lastActive,2)===today&&s.freezeWeek!==weekKey(today);
 return alive?Math.max(1,s.goal-s.minutes):null}
