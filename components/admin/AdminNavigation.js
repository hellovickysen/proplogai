'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const destinations = [
  ['Overview', '/admin'], ['RedWick', '/admin/redwick'], ['Users', '/admin/users'], ['Affiliates', '/admin/affiliates'],
  ['Promos', '/admin/promos'], ['Discounts', '/admin/discounts'], ['Tickets', '/admin/tickets'],
  ['AI Usage', '/admin/ai-usage'], ['Revenue', '/admin/revenue'], ['Prop Firms', '/admin/prop-firms'], ['Lead Gen', '/admin/lead-gen'], ['Email marketing', '/admin/marketing'],
];

export default function AdminNavigation({ ticketCount, mobile }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Admin sections" className={mobile ? 'ops-nav ops-nav-mobile sm:hidden' : 'ops-nav ops-nav-side'}>
      {destinations.map(([title, href]) => {
        const selected = pathname === href || (href !== '/admin' && pathname.startsWith(href + '/'));
        return <Link href={href} key={href} aria-current={selected ? 'page' : undefined}>
          <span>{title}</span>
          {title === 'Tickets' && ticketCount > 0 && <small aria-label={ticketCount + ' open tickets'}>{ticketCount}</small>}
        </Link>;
      })}
    </nav>
  );
}
