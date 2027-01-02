import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  MessageToPlugin,
  MessageToUI,
  BoardImportOptions,
  DEFAULT_OPTIONS,
  DEFAULT_LAYOUT,
  DEFAULT_SELECTION,
  ImportSelection,
  ImportDirection,
  BoardMeta,
  MAX_PINS,
} from './types';

type SettingKey = keyof BoardImportOptions;

// Each picture is drawn twice: without the option and with it.
const SETTINGS: Array<{ key: SettingKey; label: string; description: string; wide?: boolean; Art: (p: { on: boolean }) => JSX.Element }> = [
  { key: 'addDominantColor', label: 'Color bars', description: "Each image's colors, in proportion", wide: true, Art: ColorBarsArt },
  { key: 'preserveSections', label: 'Sections', description: 'A frame for each', Art: SectionsArt },
  { key: 'importFullSize', label: 'Full size', description: 'Original, slower', Art: FullSizeArt },
  { key: 'importCarousel', label: 'Carousels', description: 'Every image', Art: CarouselArt },
  { key: 'addSourceLink', label: 'Source links', description: 'Back to the pin', Art: SourceLinkArt },
];

const COUNT_PRESETS = [20, 50, 100];

// What the red half of the window is showing.
type Phase = 'idle' | 'loading' | 'finding' | 'placing' | 'done';

interface Notice {
  kind: 'error' | 'info';
  text: string;
}

const plural = (n: number, noun: string) => `${n.toLocaleString('en-US')} ${noun}${n === 1 ? '' : 's'}`;

function post(message: MessageToPlugin) {
  parent.postMessage({ pluginMessage: message }, '*');
}

function parseCount(value: string): number | null {
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 && n <= MAX_PINS ? n : null;
}

function App() {
  const [boardUrl, setBoardUrl] = useState('');
  const [options, setOptions] = useState<BoardImportOptions>(DEFAULT_OPTIONS);
  const [selection, setSelection] = useState<ImportSelection>(DEFAULT_SELECTION);
  const [customActive, setCustomActive] = useState(false);
  const [customValue, setCustomValue] = useState('');
  const [boardMeta, setBoardMeta] = useState<BoardMeta | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const [detail, setDetail] = useState('');
  const [progress, setProgress] = useState(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const urlInput = useRef<HTMLInputElement>(null);

  const importing = phase === 'finding' || phase === 'placing';
  const customInvalid = customActive && parseCount(customValue) === null;

  // Ready to paste as soon as the link field is on screen.
  useEffect(() => {
    if (!boardMeta) urlInput.current?.focus();
  }, [boardMeta]);

  window.onmessage = (event: MessageEvent) => {
    const message = event.data.pluginMessage as MessageToUI;
    if (!message) return;

    if (message.type === 'board-loaded') {
      setPhase('idle');
      setBoardMeta(message.meta);
      setSelection(DEFAULT_SELECTION);
      setCustomActive(false);
      setCustomValue('');
      setNotice(null);
    } else if (message.type === 'fetch-progress') {
      setDetail(
        message.scanned != null
          ? `${plural(message.scanned, 'save date')} checked`
          : `${plural(message.found, 'pin')} found`
      );
    } else if (message.type === 'import-progress') {
      if (!importing) return; // already cancelled
      setPhase('placing');
      setDetail(`${message.completed} of ${message.total}`);
      setProgress(message.total > 0 ? message.completed / message.total : 0);
    } else if (message.type === 'import-complete') {
      setPhase('done');
      setProgress(1);
      const notes = [`${plural(message.imported, 'image')} on your canvas.`];
      if (message.failed > 0) notes.push(`${message.failed} couldn't be loaded.`);
      if (message.truncated) notes.push(`Stopped at the ${MAX_PINS}-pin limit.`);
      if (message.dateOrderUnavailable) {
        notes.push("This board has no save dates, so pins were picked in board order.");
      }
      setNotice({ kind: 'info', text: notes.join(' ') });
    } else if (message.type === 'error') {
      setPhase('idle');
      setProgress(0);
      setNotice({ kind: 'error', text: message.message });
    }
  };

  // Any change after a finished import starts a new one.
  const edited = () => {
    if (phase === 'done') {
      setPhase('idle');
      setProgress(0);
    }
    setNotice(null);
  };

  const handleLoadBoard = (event: React.FormEvent) => {
    event.preventDefault();
    if (phase === 'loading') return;
    if (!boardUrl.trim()) {
      setNotice({ kind: 'error', text: 'Paste a Pinterest board link first.' });
      urlInput.current?.focus();
      return;
    }
    setNotice(null);
    setPhase('loading');
    post({ type: 'load-board', boardUrl: boardUrl.trim() });
  };

  const handleChangeBoard = () => {
    setBoardMeta(null);
    edited();
  };

  const chooseCount = (count: number | null) => {
    edited();
    setCustomActive(false);
    setSelection((s) => ({ ...s, count }));
  };

  const chooseCustom = (value: string) => {
    edited();
    setCustomActive(true);
    setCustomValue(value);
    const count = parseCount(value);
    if (count !== null) setSelection((s) => ({ ...s, count }));
  };

  const chooseDirection = (direction: ImportDirection) => {
    edited();
    setSelection((s) => ({ ...s, direction }));
  };

  const toggle = (key: SettingKey) => {
    edited();
    setOptions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleImport = () => {
    setNotice(null);
    setProgress(0);
    setDetail('');
    setPhase('finding');
    post({ type: 'import-board', boardUrl: boardUrl.trim(), options, layout: DEFAULT_LAYOUT, selection });
  };

  const handleCancel = () => {
    post({ type: 'cancel-import' });
    setPhase('idle');
    setProgress(0);
    setNotice({ kind: 'info', text: 'Cancelled. Images already placed stay on the canvas.' });
  };

  const showDirection = customActive || selection.count !== null;

  const noticeBox = (
    <div aria-live="polite">{notice && <p className={`notice notice-${notice.kind}`}>{notice.text}</p>}</div>
  );

  if (!boardMeta) {
    return (
      <form className="window start" onSubmit={handleLoadBoard}>
        <div className="from">
          <label className="headline" htmlFor="board-url">
            Paste a Pinterest board link
          </label>
          <input
            id="board-url"
            ref={urlInput}
            className="field"
            type="text"
            spellCheck={false}
            placeholder="pinterest.com/name/board"
            value={boardUrl}
            disabled={phase === 'loading'}
            onChange={(e) => {
              setBoardUrl(e.target.value);
              setNotice(null);
            }}
          />
          <button type="button" className="open-pinterest" onClick={() => post({ type: 'open-pinterest' })}>
            Open Pinterest
            <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
              <path d="M2 10L9.5 2.5M3.5 2H10V8.5" fill="none" stroke="currentColor" strokeWidth="2" />
            </svg>
          </button>
          <p className="hint">Open a public board there, then copy its link.</p>
          {noticeBox}
        </div>
        <div className="to">
          <button type="submit" className="action" disabled={phase === 'loading'}>
            {phase === 'loading' ? 'Loading board…' : 'Load board'}
          </button>
          <Arrow busy={phase === 'loading'} />
        </div>
      </form>
    );
  }

  const importLabel = customInvalid
    ? 'Import'
    : selection.count === null
      ? boardMeta.pinCount > MAX_PINS
        ? `Import first ${MAX_PINS}`
        : 'Import all'
      : `Import ${selection.count}`;

  return (
    <div className="window">
      <div className="from">
        <div className="board">
          <h1 className="headline board-name" title={boardMeta.boardName}>
            {boardMeta.boardName}
          </h1>
          <div className="board-meta">
            <span>About {plural(boardMeta.pinCount, 'pin')}</span>
            <button type="button" className="link" disabled={importing} onClick={handleChangeBoard}>
              Change board
            </button>
          </div>
        </div>

        <fieldset disabled={importing}>
          <legend>How many</legend>
          <div className="segments">
            {COUNT_PRESETS.map((n) => (
              <Segment key={n} on={!customActive && selection.count === n} onClick={() => chooseCount(n)}>
                {n}
              </Segment>
            ))}
            <Segment on={!customActive && selection.count === null} onClick={() => chooseCount(null)}>
              All
            </Segment>
            <Segment on={customActive} onClick={() => chooseCustom(customValue)}>
              Other
            </Segment>
          </div>
          {customActive && (
            <input
              className="field field-count"
              type="number"
              aria-label="Number of pins"
              autoFocus
              min={1}
              max={MAX_PINS}
              placeholder={`1 to ${MAX_PINS}`}
              value={customValue}
              aria-invalid={customInvalid && customValue !== ''}
              onChange={(e) => chooseCustom(e.target.value)}
            />
          )}
          {customInvalid && customValue !== '' && <p className="hint">Enter a whole number from 1 to {MAX_PINS}.</p>}
          {showDirection && (
            <div className="segments segments-2">
              <Segment on={selection.direction === 'newest'} onClick={() => chooseDirection('newest')}>
                Newest
              </Segment>
              <Segment on={selection.direction === 'oldest'} onClick={() => chooseDirection('oldest')}>
                Oldest
              </Segment>
            </div>
          )}
        </fieldset>

        <fieldset disabled={importing}>
          <legend>Include</legend>
          <div className="options">
            {SETTINGS.map(({ key, label, description, wide, Art }) => (
              <label className={`option ${wide ? 'option-wide' : ''}`} key={key}>
                <input type="checkbox" checked={options[key]} onChange={() => toggle(key)} />
                <span className="option-art">
                  <Art on={options[key]} />
                  <i className="tick" />
                </span>
                <span className="option-label">{label}</span>
                <span className="option-description">{description}</span>
              </label>
            ))}
          </div>
        </fieldset>
        {noticeBox}
      </div>

      <div className="to">
        {importing ? (
          <div className="action action-busy">
            <span role="status">
              {phase === 'finding' ? 'Finding pins' : 'Placing images'}
              <span className="detail">{detail || '\u00a0'}</span>
            </span>
            <button type="button" className="link" onClick={handleCancel}>
              Cancel
            </button>
          </div>
        ) : (
          <button type="button" className="action" disabled={customInvalid} onClick={handleImport}>
            {phase === 'done' ? 'Import again' : importLabel}
          </button>
        )}
        <Arrow busy={phase === 'finding'} progress={progress} />
      </div>
    </div>
  );
}

function Segment({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className="segment" aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

// A stand-in for an imported image.
function Pic({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  return (
    <svg x={x} y={y} width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
      <rect width={w} height={h} fill="#ffb8cc" />
      <circle cx={w * 0.68} cy={h * 0.34} r={Math.min(w, h) * 0.17} fill="#ff5436" />
      <path d={`M0 ${h}V${h * 0.78}L${w * 0.34} ${h * 0.46}L${w} ${h}Z`} fill="#fff" />
    </svg>
  );
}

function Art({ width = 100, children }: { width?: number; children: React.ReactNode }) {
  return (
    <svg viewBox={`0 0 ${width} 60`} aria-hidden="true">
      {children}
    </svg>
  );
}

function ColorBarsArt({ on }: { on: boolean }) {
  return (
    <Art width={204}>
      {[22, 78, 134].map((x) => (
        <g key={x}>
          <Pic x={x} y={on ? 9 : 13} w={48} h={34} />
          {on && (
            <>
              <rect x={x} y={46} width={30} height={6} fill="#ffb8cc" />
              <rect x={x + 30} y={46} width={11} height={6} fill="#fff" />
              <rect x={x + 41} y={46} width={7} height={6} fill="#ff5436" />
            </>
          )}
        </g>
      ))}
    </Art>
  );
}

function SectionsArt({ on }: { on: boolean }) {
  const cells = on ? [[15, 26], [15, 39], [57, 26], [57, 39]] : [[24, 14], [51, 14], [24, 32], [51, 32]];
  return (
    <Art>
      {on &&
        [10, 52].map((x) => (
          <g key={x}>
            <rect x={x} y={14} width={20} height={4} fill="#ff5436" />
            <rect x={x + 1} y={22} width={36} height={32} fill="none" stroke="#ff5436" strokeWidth={2} />
          </g>
        ))}
      {cells.map(([x, y]) => (
        <Pic key={`${x}-${y}`} x={on ? x + 2 : x} y={y} w={24} h={on ? 11 : 15} />
      ))}
    </Art>
  );
}

function FullSizeArt({ on }: { on: boolean }) {
  return <Art>{on ? <Pic x={12} y={6} w={76} h={48} /> : <Pic x={36} y={21} w={28} h={18} />}</Art>;
}

function CarouselArt({ on }: { on: boolean }) {
  return (
    <Art>
      {on ? (
        [8, 37, 66].map((x) => <Pic key={x} x={x} y={22} w={26} h={30} />)
      ) : (
        <>
          <rect x={51} y={19} width={18} height={22} fill="none" stroke="#4a0820" strokeDasharray="3 2.4" />
          <rect x={45} y={17} width={18} height={26} fill="#ffe3eb" stroke="#4a0820" strokeDasharray="3 2.4" />
          <Pic x={31} y={15} w={26} h={30} />
        </>
      )}
    </Art>
  );
}

function SourceLinkArt({ on }: { on: boolean }) {
  return (
    <Art>
      <Pic x={26} y={13} w={48} h={34} />
      {on && (
        <g>
          <circle cx={74} cy={45} r={11} fill="#ff5436" stroke="#4a0820" strokeWidth={2} />
          <path d="M70 49L78 41M71.5 41H78V47.5" fill="none" stroke="#4a0820" strokeWidth={2.4} />
        </g>
      )}
    </Art>
  );
}

// The two I's of the icon. The pink one sinks into the red one as images land.
function Arrow({ busy, progress = 0 }: { busy: boolean; progress?: number }) {
  return (
    <div className={`arrow ${busy ? 'arrow-busy' : ''}`} style={{ '--p': progress } as React.CSSProperties} aria-hidden="true">
      <i className="arrow-to" />
      <i className="arrow-from" />
    </div>
  );
}

const root = createRoot(document.getElementById('root')!);
root.render(<App />);
