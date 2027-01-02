// A single image ready to be placed onto the canvas
export interface PinItem {
  id: string;
  imageUrl: string;
  width: number;
  height: number;
  sourceUrl?: string;
  title?: string;
  dominantColor?: string; // hex, e.g. "#E8E8E8"
  sectionTitle?: string;
}

// Feature toggles mirroring the reference plugin's "Settings" panel,
// all available for free (no gating, no credits).
export interface BoardImportOptions {
  preserveSections: boolean;
  addDominantColor: boolean;
  importFullSize: boolean;
  importCarousel: boolean;
  addSourceLink: boolean;
}

export const DEFAULT_OPTIONS: BoardImportOptions = {
  preserveSections: false,
  addDominantColor: false,
  importFullSize: false,
  importCarousel: false,
  addSourceLink: true,
};

// Layout options for arranging imported pins
export interface LayoutOptions {
  columns: number;
  gap: number;
  frameWidth: number;
}

export const DEFAULT_LAYOUT: LayoutOptions = {
  columns: 4,
  gap: 24,
  frameWidth: 1200,
};

// A safety cap so a huge board can't hang Figma or blow past image-node limits.
export const MAX_PINS = 500;

// Which pins to import once the board's total pin count is known.
// count: null means "all" (direction is then irrelevant).
export type ImportDirection = 'newest' | 'oldest';

export interface ImportSelection {
  direction: ImportDirection;
  count: number | null;
}

export const DEFAULT_SELECTION: ImportSelection = { direction: 'newest', count: null };

// How the imported pins were ordered: by when they were saved, or by the
// board's own display order (always for "All", and the fallback otherwise).
export type PinOrder = 'saved-date' | 'board';

export interface BoardMeta {
  pinCount: number;
  boardName: string;
}

// Messages sent from the plugin sandbox (code.ts) to the UI (ui.tsx)
export type MessageToUI =
  | { type: 'board-loaded'; meta: BoardMeta }
  | { type: 'fetch-progress'; found: number; scanned?: number }
  | { type: 'import-progress'; completed: number; total: number }
  | { type: 'import-complete'; imported: number; failed: number; truncated: boolean; dateOrderUnavailable: boolean }
  | { type: 'error'; message: string };

// Messages sent from the UI (ui.tsx) to the plugin sandbox (code.ts)
export type MessageToPlugin =
  | { type: 'load-board'; boardUrl: string }
  | {
      type: 'import-board';
      boardUrl: string;
      options: BoardImportOptions;
      layout: LayoutOptions;
      selection: ImportSelection;
    }
  | { type: 'open-pinterest' }
  | { type: 'cancel-import' };
