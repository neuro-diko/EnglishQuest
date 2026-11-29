import {vi} from 'vitest';const memory=new Map<string,string>();vi.stubGlobal('localStorage',{getItem:(k:string)=>memory.get(k)??null,setItem:(k:string,v:string)=>memory.set(k,v),removeItem:(k:string)=>memory.delete(k)});

vi.stubGlobal('window',{localStorage:globalThis.localStorage});
(globalThis as any).__CLAUDE__=false;
