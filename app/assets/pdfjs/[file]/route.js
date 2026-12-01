import { readFile } from 'node:fs/promises';
import path from 'node:path';

const files = ['pdf.min.mjs', 'pdf.worker.min.mjs'];
export const dynamic = 'force-static';
export const dynamicParams = false;

export function generateStaticParams() {
  return files.map(file => ({ file }));
}

// Serve the browser distribution verbatim, including its module worker and license header.
export async function GET(request, { params }) {
  if (!files.includes(params.file)) return new Response(null, { status: 404 });
  const body = await readFile(path.join(process.cwd(), 'node_modules', 'pdfjs-dist', 'build', params.file));
  return new Response(body, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
}
