import { createHmac,randomInt } from 'node:crypto';

export const generateOTP = () => String(randomInt(100000,1000000));
export const codeDigest = (address,code,key=process.env.SUPABASE_SERVICE_ROLE_KEY) =>
  createHmac('sha256',key).update(JSON.stringify(['tool-verification',address,code])).digest('hex');
