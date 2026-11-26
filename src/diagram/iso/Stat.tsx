import { Icon, type IconName } from '../../ui/Icon';
import { useScene } from './registry';
import s from './iso.module.css';

export interface StatProps {
  id: string;
  label: string;
  value: string | number;
  /** Optional small icon beside the label. */
  icon?: IconName;
}

/** A number card in the row above the scene; flashes when its value changed since the previous scene. */
export function Stat({ id, label, value, icon }: StatProps) {
  const scene = useScene();
  const changed = !!scene?.changed.has(id);
  // A new key restarts the CSS flash: on each new value, and again on Replay (epoch).
  return (
    <div
      key={changed ? `${scene!.epoch}:${value}` : 'same'}
      data-stat={id}
      data-changed={changed ? 'true' : undefined}
      className={s.stat}
    >
      <dt>
        {icon && <Icon name={icon} size={12} />}
        {label}
      </dt>
      <dd>{value}</dd>
    </div>
  );
}
Stat.layer = 'html' as const;
