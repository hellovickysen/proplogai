import { checkout } from './checkout.mjs';

export async function POST(request) {
  try {
    return await checkout(request);
  } catch {
    return Response.json({}, {status:502});
  }
}
