/** Seedable pseudo-random helpers. Pure: the same seed always gives the same sequence. */
export type Rng=()=>number;

/** Mulberry32 PRNG → numbers in [0,1). */
export function mulberry32(seed:number):Rng{let a=seed>>>0;return ()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296}}

/** Stable 32-bit hash of a string (FNV-1a). */
export function hashString(s:string){let h=0x811c9dc5;for(let i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,0x01000193)}return h>>>0}

export const rngFrom=(seed:string|number):Rng=>mulberry32(typeof seed==='number'?seed:hashString(seed));

/** Fisher–Yates shuffle; returns a new array, input untouched. */
export function shuffle<T>(items:readonly T[],rng:Rng=Math.random):T[]{const a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}

/** Pick `n` distinct items (by position) in random order. */
export function sample<T>(items:readonly T[],n:number,rng:Rng=Math.random):T[]{return shuffle(items,rng).slice(0,Math.max(0,n))}

/** Per-page-load salt: options keep their order while a question is on screen, but differ between visits. */
export const sessionSalt=Math.floor(Math.random()*2**31);

/** Deterministic shuffle for one question: same key + salt → same order. Keeps original indexes. */
export function shuffleFor<T>(items:readonly T[],key:string,salt=sessionSalt){return shuffle(items.map((v,i)=>({v,i})),rngFrom(key+'#'+salt))}
