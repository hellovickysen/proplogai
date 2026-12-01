import DashboardShell from '@/components/layout/DashboardShell';

export const dynamic = 'force-dynamic';

export default function DashboardLayout({ children }) {
  return <DashboardShell>{children}</DashboardShell>;
}
