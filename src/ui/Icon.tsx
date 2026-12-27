import {
  Activity, AlertTriangle, AppWindow, Archive, ArrowLeft, ArrowRight, BookOpen, Braces, Brain, Check, ChevronDown,
  ChevronRight, Circle, CircleCheck,
  Clock, Code, Cog, Cpu, Database, DoorOpen, FileSearch, Folder, FolderOpen, Gauge, Globe, HardDrive, Info, Infinity as InfinityIcon,
  Laptop, Layers, Lightbulb, List, ListOrdered, Lock, FlaskConical, Network, PanelLeftClose, PanelLeftOpen, Pause, Play, RotateCcw, Server,
  SkipForward, Smartphone, Sparkles, Terminal, Timer, User, WandSparkles, Zap,
  type LucideIcon,
} from 'lucide-react';
import { siAngular, siClaude, siDocker, siExpress, siFastapi, siGo, siKubernetes, siLangchain, siLanggraph, siNestjs, siNextdotjs, siNuxt, siPython, siReact, siRust, siVuedotjs } from 'simple-icons';

/**
 * Curated icon set (imported individually to keep the bundle small).
 * To add an icon: import it from 'lucide-react' above and add a kebab-case
 * entry here; `IconName` updates automatically.
 */
const icons = {
  clock: Clock,
  infinity: InfinityIcon,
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
  'book-open': BookOpen,
  code: Code,
  terminal: Terminal,
  lightbulb: Lightbulb,
  'alert-triangle': AlertTriangle,
  info: Info,
  sparkles: Sparkles,
  timer: Timer,
  brain: Brain,
  'wand-sparkles': WandSparkles,
  'file-search': FileSearch,
  'hard-drive': HardDrive,
  activity: Activity,
  'panel-left-close': PanelLeftClose,
  'panel-left-open': PanelLeftOpen,
} satisfies Record<string, LucideIcon>;

/** Brand logos from simple-icons (CC0), drawn monochrome with currentColor. */
const brands = {
  rust: siRust,
  go: siGo,
  claude: siClaude,
  python: siPython,
  react: siReact,
  vue: siVuedotjs,
  angular: siAngular,
  express: siExpress,
  docker: siDocker,
  kubernetes: siKubernetes,
  nestjs: siNestjs,
  nextjs: siNextdotjs,
  nuxt: siNuxt,
  langchain: siLangchain,
  langgraph: siLanggraph,
  fastapi: siFastapi,
} satisfies Record<string, { path: string }>;

export type IconName = keyof typeof icons | keyof typeof brands;

function isBrand(name: IconName): name is keyof typeof brands {
  return name in brands;
}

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
  // Brand icons always draw in their --brand-* colour; a caller's colour does not apply.
  // A --brand-tile-* token (dark mode, black marks) draws a rounded tile just outside the mark.
  if (isBrand(name)) {
    return (
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        width={size}
        height={size}
        className={className}
        overflow="visible"
        style={{ color: `var(--brand-${name})` }}
        {...(title ? { role: 'img', 'aria-label': title } : { 'aria-hidden': true })}
      >
        {title ? <title>{title}</title> : null}
        <rect x={-2} y={-2} width={28} height={28} rx={5} style={{ fill: `var(--brand-tile-${name}, none)` }} />
        <path d={brands[name].path} />
      </svg>
    );
  }
  const Cmp = icons[name];
  return title ? (
    <Cmp size={size} className={className} role="img" aria-label={title}>
      <title>{title}</title>
    </Cmp>
  ) : (
    <Cmp size={size} className={className} aria-hidden="true" />
  );
}
