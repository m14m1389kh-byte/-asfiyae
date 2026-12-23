import { Aperture, Camera, Clapperboard, Film, LayoutGrid, Mic } from 'lucide-react';
import type { Capability } from '../../types';

const ICONS = [Clapperboard, LayoutGrid, Camera, Film, Mic, Aperture];

interface Props {
  capability: Capability;
  index: number;
}

/** کارت توانمندی/حوزه فعالیت — محتوا از فایل داده قابل تغییر است */
export function CapabilityCard({ capability, index }: Props) {
  const Icon = ICONS[index % ICONS.length];
  return (
    <article className="capability-card">
      <div className="capability-card__icon">
        <Icon size={24} aria-hidden="true" />
      </div>
      <h3>
        {capability.title}
        {capability.isPlaceholder && (
          <span className="chip chip--preview" style={{ marginInlineStart: 8 }}>
            نمونه
          </span>
        )}
      </h3>
      <p>{capability.description}</p>
    </article>
  );
}
