import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { codeDigest } from '@/lib/tool-code.mjs';

export async function POST(request) {
  try {
    const {email,code}=await request.json();
    if (typeof email!=='string'||email.length>254||typeof code!=='string'||!/^\d{6}$/.test(code.trim()))
      return NextResponse.json({error:'Enter your email and six-digit code.'},{status:400});
    const addr=email.trim().toLowerCase();
    const {data,error}=await createAdminClient().rpc('consume_tool_code',{addr,code_digest:codeDigest(addr,code.trim())});
    if (error) throw new Error();
    if (data===200) return NextResponse.json({success:true,verified:true});
    const errors={400:'Incorrect code. Please try again.',410:'Code expired or used. Request a new one.',429:'Too many attempts. Request a new code.'};
    return NextResponse.json({error:errors[data]||'Verification unavailable.'},{status:errors[data]?data:503});
  } catch {
    return NextResponse.json({error:'Verification unavailable. Please retry.'},{status:503});
  }
}
