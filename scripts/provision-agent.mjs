import {ElevenLabsClient} from '@elevenlabs/elevenlabs-js';
import {readFile,writeFile} from 'node:fs/promises';
import {agentConfig} from '../worker/agent-config.mjs';
const client=new ElevenLabsClient();
let saved;
try{saved=JSON.parse(await readFile('.openai/elevenlabs-agent.json','utf8'))}catch{}
if(saved?.agent_id){console.log(JSON.stringify({agent_id:saved.agent_id,reused:true}));process.exit(0)}
const page=await client.conversationalAi.agents.list();
const existing=page.agents?.find(a=>a.name===agentConfig.name);
const agent=existing??await client.conversationalAi.agents.create(agentConfig);
const id=agent.agentId;
if(!id)throw Error('Agent ID not returned');
await writeFile('.openai/elevenlabs-agent.json',JSON.stringify({agent_id:id},null,2)+'\n');
console.log(JSON.stringify({agent_id:id,reused:!!existing}));
