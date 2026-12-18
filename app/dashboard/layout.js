import {headers} from 'next/headers';
import DashboardShell from '@/components/layout/DashboardShell';
import {RegistrationInsights} from '@/components/landing/RegistrationInsights';

export const dynamic = 'force-dynamic';

export default function DashboardLayout({ children }) {
  return <DashboardShell>{!headers().has('x-workspace-demo') && process.env.MARKETING_SIGNUP_ENABLED==='true' && <RegistrationInsights/>}{children}</DashboardShell>;
}
