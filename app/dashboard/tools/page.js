import StudioSurface from '@/components/layout/StudioSurface';
import ToolCard from '@/components/tools/ToolCard';

export const metadata = { title: 'Tools | PropLogAI' };

const TOOLS = [
  {
    title: 'Prop Test Pass Probability',
    subtitle:
      'Estimate challenge pass odds from your trades.',
    icon: '🎯',
    href: '/dashboard/tools/probability-analyzer',
    color: 'linear-gradient(120deg, #a78bfa, #22d3ee)',
  },
  {
    title: 'Consistency Calculator',
    subtitle:
      'Check if your best trade meets the payout rule.',
    icon: '📐',
    href: '/dashboard/tools/consistency-calculator',
    color: 'linear-gradient(120deg, #a78bfa, #22d3ee)',
  },
];

export default function ToolsPage() {
  return (
    <StudioSurface kind="tools">
      <div className="min-h-screen p-4 md:p-8">
      <div className="mx-auto max-w-6xl">
        <header className="mb-8">
          <h1 className="font-display text-2xl font-bold text-white md:text-3xl">
            Tools
          </h1>
          <p className="mt-2 text-sm text-white/55 md:text-base">
            Prop firm calculators &amp; utilities
          </p>
        </header>

        <div className="grid max-w-[664px] grid-cols-2 gap-3 sm:gap-4">
          {TOOLS.map((tool) => (
            <ToolCard key={tool.href} {...tool} square />
          ))}
        </div>
      </div>
    </div>
    </StudioSurface>
  );
}
