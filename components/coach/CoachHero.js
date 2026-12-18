import WorkspaceParticles from '@/components/dashboard/WorkspaceParticles';
import './coach.css';

export default function CoachHero() {
  return (
    <header className="ws-hero coach-hero">
      <WorkspaceParticles />
      <div><p className="ws-account"><i aria-hidden="true" /> Across all accounts</p>
        <h1>Propol <span>AI Coach</span></h1>
        <p className="coach-intro">A review of your trading habits and one focus for your next session.</p>
      </div>
    </header>
  );
}
