import { sendEmail, toolMessage } from '@/lib/email';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { validateEmail } from '@/lib/disposable-emails';

const supabase = () => createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
);

import { generateOTP,codeDigest } from '@/lib/tool-code.mjs';

async function sendOTPEmail(email, code) {
  const res = await sendEmail({
      to: email,
      idempotencyKey: 'tool/' + crypto.randomUUID(),
      ...toolMessage(code),
  });

  if (!res.ok) {
    throw new Error('Failed to send verification email.');
  }
}

/* ── Handler ───────────────────────────────────────────────── */

export async function POST(request) {
  try {
    const { email } = await request.json();
    const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'unknown';

    // Validate email
    const { valid, error } = validateEmail(email);
    if (!valid) {
      return NextResponse.json({ error }, { status: 400 });
    }

    const addr = email.trim().toLowerCase();
    if (addr.length>254 || /[,;<>]/.test(addr)) return NextResponse.json({error:'Invalid email.'},{status:400});
    const code = generateOTP();
    const db = supabase();
    const digest = codeDigest(addr,code);
    const { data, error: dbError } = await db.rpc('issue_tool_code',{
      addr,client_key_in:codeDigest('client',ip),code_digest:digest,
    });
    if (dbError) return NextResponse.json({error:'Verification unavailable. Try again later.'},{status:503});
    if (!data) return NextResponse.json({error:'Too many requests. Try again later.'},{status:429});
    try {
      await sendOTPEmail(addr,code);
    } catch {
      await db.from('tool_leads').update({otp_code:null,otp_expires:null}).eq('email',addr).eq('otp_code',digest);
      return NextResponse.json({error:'Could not send the code. Please retry later.'},{status:503});
    }

    return NextResponse.json({ success: true, message: 'Verification code sent.' });
  } catch {
    return NextResponse.json({ error: 'Failed to send verification code.' }, { status: 500 });
  }
}
