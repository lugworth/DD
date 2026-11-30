import type * as React from 'react';

export type Surface = 'black' | 'night' | 'cream';
export type ToastStatus = 'ok' | 'warn' | 'err' | 'info';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  primaryAction?: { label: string; onClick: () => void; variant?: 'primary' | 'danger' };
  secondaryAction?: { label: string; onClick: () => void };
  accentColor?: string;
}

export interface ToastProps {
  id: string;
  status: ToastStatus;
  title: string;
  message?: string;
  onDismiss?: (id: string) => void;
}

export interface TooltipProps {
  content: React.ReactNode;
  position?: 'top' | 'bottom' | 'left' | 'right';
  children: React.ReactElement;
  accent?: string;
  /** Start shown (uncontrolled); hover/focus still toggle it. */
  defaultOpen?: boolean;
}

/** Planned — props reserved, no implementation exported yet (spec-only in preview/). */
export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  items: Array<{ id: string; category: string; label: string; shortcut?: string; onSelect: () => void }>;
}

export declare function Modal(props: ModalProps): React.ReactElement | null;
export declare function Toast(props: ToastProps): React.ReactElement;
export declare function Tooltip(props: TooltipProps): React.ReactElement;
