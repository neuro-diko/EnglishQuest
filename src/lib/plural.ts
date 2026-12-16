/** Русские формы слова после числа: plural(1,['слово','слова','слов']) → 'слово', 2 → 'слова', 5 → 'слов'. */
export type Forms=readonly [one:string,few:string,many:string];
export const plural=(n:number,[one,few,many]:Forms)=>{const a=Math.abs(Math.trunc(n))%100,b=a%10;if(a>10&&a<20)return many;if(b===1)return one;if(b>=2&&b<=4)return few;return many};
export const count=(n:number,forms:Forms)=>`${n} ${plural(n,forms)}`;
export const WORDS=['слово','слова','слов'] as const;
export const ANSWERS=['ответ','ответа','ответов'] as const;
export const LINES=['реплика','реплики','реплик'] as const;
export const DAYS=['день','дня','дней'] as const;
export const ACTIVE_DAYS=['активный день','активных дня','активных дней'] as const;
export const MINUTES=['минута','минуты','минут'] as const;
export const QUESTIONS=['вопрос','вопроса','вопросов'] as const;
export const TASKS=['задание','задания','заданий'] as const;
export const CLEAR_ANSWERS=['понятный ответ','понятных ответа','понятных ответов'] as const;
