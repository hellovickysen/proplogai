import WorkspaceParticles from '@/components/dashboard/WorkspaceParticles';
import './studio.css';

export default function StudioSurface({ kind, children }) {
  return (
    <div className={`studio-surface studio-${kind}`}>
      <div className="studio-field" aria-hidden="true"><WorkspaceParticles /></div>
      {children}
    </div>
  );
}
