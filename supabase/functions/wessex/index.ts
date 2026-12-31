import { handle } from './service.mjs';

const base = Deno.env.get('SUPABASE_URL')!;
const secrets = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}');
const key = secrets.default || Object.values(secrets)[0] || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const serverHeaders = new Headers({apikey:key, 'Content-Type':'application/json'});
if (!key.startsWith('sb_secret_')) serverHeaders.set('Authorization','Bearer '+key);

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Cache-Control':'no-store'
};

async function rpc(name:string, body:object) {
  const res = await fetch(base+'/rest/v1/rpc/'+name, {
    method:'POST', headers:serverHeaders, body:JSON.stringify(body)
  });
  if (!res.ok) {
    console.error(name,res.status,(await res.json()).code);
    throw new Error('Opslaan mislukt. Ververs je dorp.');
  }
  return res.json();
}

Deno.serve(async req => {
  if (req.method==='OPTIONS') return new Response(null,{headers});
  try {
    if (req.method!=='POST') throw new Error('POST vereist.');
    const raw=await req.text();
    if (raw.length>2048) throw new Error('Opdracht te groot.');
    const auth=req.headers.get('authorization');
    let uid=null;
    if (auth) {
      const result=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:auth}});
      if (!result.ok) throw new Error('Meld je opnieuw aan voor je collectie.');
      const user=await result.json();
      if (user.email_confirmed_at && !user.is_anonymous) uid=user.id;
    }
    const result=await handle(JSON.parse(raw),uid,rpc);
    return Response.json(result,{headers});
  } catch (error) {
    const message=error instanceof Error ? error.message : 'Onbekende fout.';
    return Response.json({error:message},{headers,status:400});
  }
});

