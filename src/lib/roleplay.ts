export interface RoleplayReply {reply:string;feedback:string;correction:string;accepted:boolean;done:boolean}
export function parseRoleplayReply(raw:string):RoleplayReply{
 const clean=raw.trim().replace(/^```(?:json)?\s*/,'').replace(/\s*```$/,'');
 try{const value=JSON.parse(clean);if(!value||typeof value.reply!=='string'||!value.reply.trim())throw Error();return {reply:value.reply.slice(0,2000),feedback:typeof value.feedback==='string'?value.feedback.slice(0,2000):'',correction:typeof value.correction==='string'?value.correction.slice(0,1000):'',accepted:value.accepted===true,done:value.done===true}}
 catch{return {reply:raw.slice(0,2000),feedback:'Для этой реплики разбор не получен. Можно продолжить разговор.',correction:'',accepted:false,done:false}}
}
