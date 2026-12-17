import {
  Activity, AlertTriangle, AppWindow, Archive, ArrowLeft, ArrowRight, BookOpen, Braces, Check, ChevronDown,
  ChevronRight, Circle, CircleCheck,
  Clock, Code, Cog, Cpu, Database, DoorOpen, Folder, FolderOpen, Gauge, Globe, HardDrive, Info,
  Laptop, Layers, Lightbulb, List, ListOrdered, Lock, FlaskConical, Network, PanelLeftClose, PanelLeftOpen, Pause, Play, RotateCcw, Server,
  SkipForward, Smartphone, Sparkles, SquareTerminal, Squirrel, Terminal, Timer, User, Zap,
  type LucideIcon,
} from 'lucide-react';

/**
 * Curated icon set (imported individually to keep the bundle small).
 * To add an icon: import it from 'lucide-react' above and add a kebab-case
 * entry here; `IconName` updates automatically.
 */
const icons = {
  clock: Clock,
  gauge: Gauge,
  'list-ordered': ListOrdered,
  'rotate-ccw': RotateCcw,
  pause: Pause,
  play: Play,
  'skip-forward': SkipForward,
  'arrow-right': ArrowRight,
  'arrow-left': ArrowLeft,
  folder: Folder,
  'folder-open': FolderOpen,
  check: Check,
  circle: Circle,
  'circle-check': CircleCheck,
  'chevron-down': ChevronDown,
  'chevron-right': ChevronRight,
  server: Server,
  database: Database,
  zap: Zap,
  list: List,
  laptop: Laptop,
  smartphone: Smartphone,
  'app-window': AppWindow,
  globe: Globe,
  'door-open': DoorOpen,
  cog: Cog,
  archive: Archive,
  lock: Lock,
  user: User,
  cpu: Cpu,
  network: Network,
  layers: Layers,
  'flask-conical': FlaskConical,
  braces: Braces,
  'square-terminal': SquareTerminal,
  squirrel: Squirrel,
  'book-open': BookOpen,
  code: Code,
  terminal: Terminal,
  lightbulb: Lightbulb,
  'alert-triangle': AlertTriangle,
  info: Info,
  sparkles: Sparkles,
  timer: Timer,
  'hard-drive': HardDrive,
  activity: Activity,
  'panel-left-close': PanelLeftClose,
  'panel-left-open': PanelLeftOpen,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof icons;

export function Icon({
  name,
  size = 16,
  className,
  title,
}: {
  name: IconName;
  size?: number;
  className?: string;
  title?: string;
}) {
  const Cmp = icons[name];
  return title ? (
    <Cmp size={size} className={className} role="img" aria-label={title}>
      <title>{title}</title>
    </Cmp>
  ) : (
    <Cmp size={size} className={className} aria-hidden="true" />
  );
}
