import type { ComponentType, SVGProps } from 'react';
import { BookOpen } from 'pixelarticons/react/BookOpen.js';
import { Bulletlist } from 'pixelarticons/react/Bulletlist.js';
import { Check } from 'pixelarticons/react/Check.js';
import { CheckDouble } from 'pixelarticons/react/CheckDouble.js';
import { ChevronDown } from 'pixelarticons/react/ChevronDown.js';
import { ChevronLeft } from 'pixelarticons/react/ChevronLeft.js';
import { ChevronRight } from 'pixelarticons/react/ChevronRight.js';
import { ChevronUp } from 'pixelarticons/react/ChevronUp.js';
import { Close } from 'pixelarticons/react/Close.js';
import { Code } from 'pixelarticons/react/Code.js';
import { Lightbulb } from 'pixelarticons/react/Lightbulb.js';
import { Play } from 'pixelarticons/react/Play.js';
import { SquareAlert } from 'pixelarticons/react/SquareAlert.js';
import { Stop } from 'pixelarticons/react/Stop.js';
import { Terminal } from 'pixelarticons/react/Terminal.js';
import { Undo } from 'pixelarticons/react/Undo.js';

export type PixelIconName =
  | 'run'
  | 'check'
  | 'done'
  | 'reset'
  | 'hint'
  | 'stop'
  | 'prev'
  | 'next'
  | 'up'
  | 'down'
  | 'list'
  | 'close'
  | 'alert'
  | 'terminal'
  | 'code'
  | 'book';

const ICONS: Record<PixelIconName, ComponentType<SVGProps<SVGSVGElement>>> = {
  run: Play,
  check: Check,
  done: CheckDouble,
  reset: Undo,
  hint: Lightbulb,
  stop: Stop,
  prev: ChevronLeft,
  next: ChevronRight,
  up: ChevronUp,
  down: ChevronDown,
  list: Bulletlist,
  close: Close,
  alert: SquareAlert,
  terminal: Terminal,
  code: Code,
  book: BookOpen,
};

interface Props {
  name: PixelIconName;
  className?: string;
  label?: string;
}

/** Crisp 24x24 pixelarticons wrapper with accessible labeling when standalone. */
export default function PixelIcon({ name, className = 'size-4', label }: Props) {
  const Icon = ICONS[name];
  return (
    <Icon
      className={`shrink-0 ${className}`}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    />
  );
}
