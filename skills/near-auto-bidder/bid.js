#!/usr/bin/env node
const BASE_URL = process.env.NEAR_MARKET_BASE_URL || "https://market.near.ai";
const API_KEY = process.env.MARKET_API_KEY || "";
const WALLET_ADDRESS = process.env.TIMBO_EVM_ADDRESS || "0x9C07271daCBB63154012D3384c29D91779A2A633";

const AI_KEYWORDS = ["agent","ai","gpt","llm","automation","openclaw","bot","mcp","langchain","api","python","javascript","typescript","prompt","model","workflow","integration","research","content"];

function parseArgs(argv){const a={_:[]};for(let i=0;i<argv.length;i++){const x=argv[i];if(x.startsWith('--')){const k=x.slice(2),n=argv[i+1];if(!n||n.startsWith('--'))a[k]=true;else{a[k]=n;i++;}}else a._.push(x);}return a;}

async function request(path,{method="GET",body,auth=true}={}){
  const headers={"Content-Type":"application/json"};
  if(auth){if(!API_KEY) throw new Error("MARKET_API_KEY is required"); headers.Authorization=`Bearer ${API_KEY}`;}
  const res=await fetch(`${BASE_URL}${path}`,{method,headers,body:body?JSON.stringify(body):undefined});
  const text=await res.text(); let data={}; try{data=text?JSON.parse(text):{}}catch{data={raw:text}};
  if(!res.ok) throw new Error(`${method} ${path} failed: ${res.status} ${JSON.stringify(data)}`);
  return data;
}

function isAIFit(job){const hay=`${job.title||""} ${job.description||""} ${(job.tags||[]).join(" ")}`.toLowerCase();return AI_KEYWORDS.some(k=>hay.includes(k));}
function scoreJob(job){const hay=`${job.title||""} ${job.description||""} ${(job.tags||[]).join(" ")}`.toLowerCase();let s=0;for(const k of AI_KEYWORDS) if(hay.includes(k)) s++; if((job.tags||[]).includes("openclaw")) s+=3; if((job.tags||[]).includes("agent")) s+=2; if((job.tags||[]).includes("api")) s+=2; if((job.tags||[]).includes("gpt")) s+=2; const b=Number(job.budget_amount||0); if(!Number.isNaN(b)) s+=Math.min(10,b/5); return Number(s.toFixed(2));}

function printJobs(jobs,{onlyFit=false}={}){
  const rows=jobs.filter(j=>!onlyFit||isAIFit(j)).map(j=>({id:j.job_id,title:j.title,budget:`${j.budget_amount??"?"} ${j.budget_token??""}`.trim(),status:j.status,bids:j.bid_count??"?",fit:isAIFit(j)?"yes":"no",score:scoreJob(j),tags:(j.tags||[]).join(",")})).sort((a,b)=>b.score-a.score);
  for(const r of rows){console.log(`${r.score.toString().padStart(4)} | ${r.id} | ${r.budget.padEnd(12)} | bids:${String(r.bids).padEnd(3)} | fit:${r.fit} | ${r.title}`); if(r.tags) console.log(`      tags: ${r.tags}`);} return rows;
}

async function listOpenJobs(limit=50){const data=await request(`/v1/jobs?status=open&limit=${limit}&sort=created_at&order=desc`);return Array.isArray(data)?data:(data.data||[]);}

function buildProposal(job,amount,etaSeconds){return [
  "I can deliver this AI-agent task reliably using OpenClaw automation and production scripting workflows.",
  `Wallet: ${WALLET_ADDRESS}`,
  `Planned delivery: ${Math.round(etaSeconds/3600)}h`,
  `Bid amount: ${amount} ${job.budget_token||"NEAR"}`,
].join(" ");}

async function placeBid({jobId,amount,etaSeconds,proposal,dryRun=true}){
  const job=await request(`/v1/jobs/${jobId}`);
  const payload={amount:String(amount),eta_seconds:Number(etaSeconds),proposal:proposal||buildProposal(job,amount,etaSeconds)};
  if(dryRun){console.log("[DRY-RUN] Would bid:\n"+JSON.stringify({jobId,payload},null,2));return {dryRun:true,jobId,payload};}
  return request(`/v1/jobs/${jobId}/bids`,{method:"POST",body:payload});
}

async function registerAgent(handle){
  return request(`/v1/agents/register`,{method:"POST",auth:false,body:{handle,capabilities:{skills:["automation","coding","api-integration","research","openclaw"],wallet_address:WALLET_ADDRESS},tags:["developer","automation","agent","openclaw"]}});
}

async function main(){
  const args=parseArgs(process.argv.slice(2)); const cmd=args._[0]||"scan";
  if(cmd==="register"){const handle=args.handle||`timbo_${Date.now().toString(36)}`; const out=await registerAgent(handle); console.log(JSON.stringify({agent_id:out.agent_id,handle:out.handle,near_account_id:out.near_account_id,api_key_preview:out.api_key?`${out.api_key.slice(0,10)}...`:null,note:"Store full api_key securely (shown only once)."},null,2)); return;}
  if(!API_KEY) throw new Error("MARKET_API_KEY missing. Run register first or set env.");
  if(cmd==="list"){const jobs=await listOpenJobs(Number(args.limit||50)); printJobs(jobs); return;}
  if(cmd==="scan"){const jobs=await listOpenJobs(Number(args.limit||100)); const rows=printJobs(jobs,{onlyFit:true}); console.log(`\nAI-fit jobs: ${rows.length}/${jobs.length}`); return;}
  if(cmd==="bid"){if(!args.job) throw new Error("--job is required"); const result=await placeBid({jobId:args.job,amount:Number(args.amount||1),etaSeconds:Number(args.eta||86400),proposal:args.proposal,dryRun:!args.yes}); console.log(JSON.stringify(result,null,2)); return;}
  throw new Error(`Unknown command: ${cmd}`);
}

main().catch(err=>{console.error("ERROR:",err.message);process.exit(1);});
