import { useEffect, useRef } from 'react';
import { shiftTime } from '../game/engine';
import { SCENARIO_BY_ID } from '../game/scenarios';
import type { GameState, LogEntry } from '../game/types';
import { Icon } from '../ui/Icon';

interface RunningLogProps {
  state: GameState;
}

function LogRow({ entry }: { entry: LogEntry }) {
  if (entry.kind === 'day-end') {
    return (
      <div className="log-entry log-entry--day-end">
        <span className="log-star" aria-hidden="true">
          <Icon name="star" size={14} />
        </span>
        <p>{entry.text}</p>
      </div>
    );
  }

  return (
    <div className={`log-entry log-entry--${entry.kind} ${entry.actor ? `log-entry--${entry.actor}` : ''}`}>
      <span className="log-time">
        D{entry.day} · {shiftTime(entry.shift)}
      </span>
      <p>{entry.text}</p>
    </div>
  );
}

export function RunningLog({ state }: RunningLogProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const stickToBottom = useRef(true);

  useEffect(() => {
    const list = listRef.current;
    if (list && stickToBottom.current) {
      list.scrollTop = list.scrollHeight;
    }
  }, [state.nextId]);

  const handleScroll = () => {
    const list = listRef.current;
    if (!list) return;
    stickToBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 56;
  };

  return (
    <section className="panel log-panel" aria-label="Running log">
      <div className="log-head">
        <div>
          <p className="eyebrow">Every shift, in plain words</p>
          <h2 className="section-title">Running log</h2>
        </div>
        <span className={`log-live ${state.paused ? 'is-paused' : ''}`}>
          <span className="log-live-dot" aria-hidden="true" />
          {state.paused ? 'Paused' : 'Live'}
        </span>
      </div>

      <div
        className="log-list"
        ref={listRef}
        onScroll={handleScroll}
        role="log"
        aria-label="What happened, newest at the bottom"
        tabIndex={0}
      >
        {state.log.map((entry) => (
          <LogRow key={entry.id} entry={entry} />
        ))}
      </div>

      <div className="log-meta">
        <span>
          <strong>{SCENARIO_BY_ID[state.scenarioId].name}</strong>
        </span>
        <span>
          seed <code>{state.seed}</code>
        </span>
      </div>
    </section>
  );
}
