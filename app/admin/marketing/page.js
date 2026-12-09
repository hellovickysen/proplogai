import { marketingAdmin } from './actions';
import MarketingPanel from '@/components/admin/MarketingPanel';

export const dynamic = 'force-dynamic';
export const metadata = {title:'Email marketing | PropLogAI'};
export default async function MarketingPage() {
  const data = await marketingAdmin();
  return <section className="mx-auto max-w-6xl">
    <header className="studio-mast"><h1>Email marketing</h1>
      <p>Review subscribers, choose an audience and schedule a broadcast.</p></header>
    {data.error ? <p role="alert">{data.error}</p> : <MarketingPanel data={data} />}
  </section>;
}
