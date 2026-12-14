import DashboardShell from '@/components/layout/DashboardShell';
import {RegistrationInsights} from '@/components/landing/RegistrationInsights';

export const dynamic = 'force-dynamic';

export default function DashboardLayout({ children }) {
  return <DashboardShell>{process.env.MARKETING_SIGNUP_ENABLED==='true' && <RegistrationInsights/>}{children}</DashboardShell>;
}
