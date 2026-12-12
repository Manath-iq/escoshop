export async function checkGemini(key:string){
  const headers={'Content-Type':'application/json','x-goog-api-key':key};
  async function failure(response:Response,stage:string){
    const body=await response.json() as {error?:{status?:string;message?:string;details?:{reason?:string}[]}};
    const error=body.error;
    // Return only bounded categorical diagnostics, never the upstream text or credentials.
    const reason=error?.details?.find(d=>d.reason)?.reason;
    const safe=(s:string|undefined)=>s&&/^[A-Z_]{1,80}$/.test(s)?s:undefined;
    const message=error?.message||'';
    const category=/location|region|country/i.test(message)?'LOCATION_RESTRICTION':/expired/i.test(message)?'EXPIRED_CREDENTIAL':/API key not valid|invalid api key/i.test(message)?'INVALID_API_KEY':/quota|billing/i.test(message)?'QUOTA_OR_BILLING':'UPSTREAM_ERROR';
    return {ok:false,stage,httpStatus:response.status,status:safe(error?.status),reason:safe(reason),category};
  }
  try{
    const list=await fetch('https://generativelanguage.googleapis.com/v1beta/models?pageSize=1000',{headers,signal:AbortSignal.timeout(15000)});
    if(!list.ok)return failure(list,'models');
    const data=await list.json() as {models?:{name:string;supportedGenerationMethods?:string[]}[]};
    const names=(data.models||[]).filter(m=>m.supportedGenerationMethods?.includes('generateContent')).map(m=>m.name.replace('models/',''));
    const model=['gemini-2.5-flash-lite','gemini-2.5-flash','gemini-3.1-flash-lite','gemini-3-flash-preview'].find(m=>names.includes(m));
    if(!model)return {ok:false,stage:'models',category:'NO_SUPPORTED_MODEL'};
    const response=await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,{method:'POST',headers,body:JSON.stringify({contents:[{parts:[{text:'Ответь одним словом: готово'}]}],generationConfig:{maxOutputTokens:128}}),signal:AbortSignal.timeout(25000)});
    if(!response.ok)return failure(response,'generation');
    const answer=await response.json() as {candidates?:{content?:{parts?:{text?:string}[]}}[]};
    return {ok:!!answer.candidates?.[0]?.content?.parts?.some(p=>p.text),stage:'generation',model,httpStatus:response.status};
  }catch{return {ok:false,stage:'connection',category:'NETWORK_OR_TIMEOUT'};}
}
