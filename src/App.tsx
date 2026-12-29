import { useEffect, useReducer, useState } from 'react';
import { DecisionStrip } from './components/DecisionStrip';
import { Inspector } from './components/Inspector';
import { NewRunDialog } from './components/NewRunDialog';
import { OfficeScene } from './components/OfficeScene';
import { RunningLog } from './components/RunningLog';
import { TopBar } from './components/TopBar';
import { BASE_TICK_MS } from './game/constants';
import { gameReducer } from './game/engine';
import { restoreOrCreate, saveGame, type StorageLike } from './game/persistence';
import type { ActorId, ScenarioId, Speed } from './game/types';
import { Icon } from './ui/Icon';

function getStorage(): StorageLike | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export default function App() {
  const [state, dispatch] = useReducer(gameReducer, getStorage(), restoreOrCreate);
  const [inspected, setInspected] = useState<ActorId>('dex');
  const [newRunOpen, setNewRunOpen] = useState(false);

  // The automatic clock. Pause clears it. A speed change restarts it at the new interval.
  useEffect(() => {
    if (state.paused) return;
    const interval = window.setInterval(() => {
      dispatch({ type: 'tick' });
    }, BASE_TICK_MS / state.speed);
    return () => window.clearInterval(interval);
  }, [state.paused, state.speed]);

  // Save after every change, including pause and speed.
  useEffect(() => {
    saveGame(getStorage(), state);
  }, [state]);

  const handleSpeed = (speed: Speed) => dispatch({ type: 'set-speed', speed });
  const handleReset = () => dispatch({ type: 'reset' });
  const handleStartNewRun = (scenarioId: ScenarioId, seed: string) => {
    dispatch({ type: 'new-game', scenarioId, seed });
    setNewRunOpen(false);
    setInspected('dex');
  };

  const highlight = state.lastHighlight;
  const highlightBody = highlight ? highlight.highlight.replace(/^Day \d+:\s*/, '') : '';

  return (
    <div className="app">
      <TopBar
        state={state}
        onTogglePause={() => dispatch({ type: 'toggle-pause' })}
        onStep={() => dispatch({ type: 'step' })}
        onSpeed={handleSpeed}
        onReset={handleReset}
        onOpenNewRun={() => setNewRunOpen(true)}
      />

      <main className="workspace">
        <div className="left-col">
          <section className="scene-card" aria-label="The office">
            <div className="scene-head">
              <div className="scene-head-left">
                <span className="scene-chip">Room 4B · Open plan</span>
                <span className="scene-address">Third floor, by the good coffee</span>
              </div>
              <span className="scene-hint">
                <Icon name="spark" size={14} />
                Click a character to read their mind
              </span>
            </div>

            <OfficeScene state={state} inspected={inspected} onInspect={setInspected} />

            {highlight && (
              <div className="highlight-banner" role="status" aria-live="polite">
                <span className="highlight-star" aria-hidden="true">
                  <Icon name="star" size={18} />
                </span>
                <div className="highlight-copy">
                  <span className="highlight-kicker">End of Day {highlight.day}</span>
                  <p>{highlightBody}</p>
                </div>
              </div>
            )}
          </section>

          <DecisionStrip state={state} />

          <p className="page-tip">
            <kbd>Pause</kbd> freezes the room. <kbd>Step</kbd> walks one shift at a time. <kbd>Reset</kbd> replays
            this scenario and seed.
          </p>
        </div>

        <aside className="right-col" aria-label="Character details and log">
          <Inspector state={state} actor={inspected} onSelect={setInspected} />
          <RunningLog state={state} />
        </aside>
      </main>

      {newRunOpen && (
        <NewRunDialog
          currentScenarioId={state.scenarioId}
          currentSeed={state.seed}
          onClose={() => setNewRunOpen(false)}
          onStart={handleStartNewRun}
        />
      )}
    </div>
  );
}
