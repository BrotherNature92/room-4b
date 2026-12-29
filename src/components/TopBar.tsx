import { SPEEDS, SHIFTS_PER_DAY } from '../game/constants';
import { shiftTime } from '../game/engine';
import { SCENARIO_BY_ID } from '../game/scenarios';
import type { GameState, Speed } from '../game/types';
import { Icon } from '../ui/Icon';

interface TopBarProps {
  state: GameState;
  onTogglePause: () => void;
  onStep: () => void;
  onSpeed: (speed: Speed) => void;
  onReset: () => void;
  onOpenNewRun: () => void;
}

export function TopBar({ state, onTogglePause, onStep, onSpeed, onReset, onOpenNewRun }: TopBarProps) {
  const paused = state.paused;
  const time = shiftTime(state.shift);

  return (
    <header className="topbar">
      <div className="brand">
        <div className="brand-mark" aria-hidden="true">
          4B
        </div>
        <div>
          <h1 className="brand-title">Room 4B</h1>
          <p className="brand-sub">Two desks. One empty chair.</p>
        </div>
      </div>

      <div
        className={`clock-panel ${paused ? 'is-paused' : 'is-running'}`}
        aria-label={`Day ${state.day}, ${time}, shift ${state.shift + 1} of ${SHIFTS_PER_DAY}, ${paused ? 'paused' : 'running'}`}
      >
        <div className="clock-badges">
          <span className="day-pill">Day {state.day}</span>
          <span className="run-state">
            <span className="run-dot" aria-hidden="true" />
            {paused ? 'Paused' : 'Running'}
          </span>
        </div>
        <div className="clock-main">
          <span className="clock-time">{time}</span>
          <span className="clock-shift">
            Shift {state.shift + 1} of {SHIFTS_PER_DAY}
          </span>
        </div>
        <div className="shift-pips" aria-hidden="true">
          {Array.from({ length: SHIFTS_PER_DAY }, (_, index) => (
            <span
              key={index}
              className={`shift-pip ${index < state.shift ? 'is-done' : ''} ${index === state.shift ? 'is-active' : ''}`}
            />
          ))}
        </div>
      </div>

      <div className="controls" role="group" aria-label="Clock and run controls">
        <button
          type="button"
          className={`btn btn--primary ${paused ? 'is-paused' : ''}`}
          onClick={onTogglePause}
          aria-label={paused ? 'Play the clock' : 'Pause the clock'}
        >
          <Icon name={paused ? 'play' : 'pause'} size={16} />
          <span>{paused ? 'Play' : 'Pause'}</span>
        </button>
        <button
          type="button"
          className="btn btn--ghost"
          onClick={onStep}
          disabled={!paused}
          title={paused ? 'Advance one shift and stay paused.' : 'Pause first, then step one shift.'}
        >
          <Icon name="step" size={15} />
          <span>Step</span>
        </button>

        <div className="speed-group" role="group" aria-label="Clock speed">
          {SPEEDS.map((speed) => (
            <button
              key={speed}
              type="button"
              className={`speed-btn ${state.speed === speed ? 'is-active' : ''}`}
              aria-pressed={state.speed === speed}
              aria-label={`${speed} times speed`}
              onClick={() => onSpeed(speed)}
            >
              {speed}×
            </button>
          ))}
        </div>

        <span className="control-sep" aria-hidden="true" />

        <button
          type="button"
          className="btn btn--ghost"
          onClick={onReset}
          title={`Restart ${SCENARIO_BY_ID[state.scenarioId].name} with seed "${state.seed}" from Day 1.`}
        >
          <Icon name="reset" size={16} />
          <span>Reset</span>
        </button>
        <button type="button" className="btn btn--outline" onClick={onOpenNewRun} title="Pick a scenario or seed.">
          <Icon name="sliders" size={16} />
          <span>New run</span>
        </button>
      </div>
    </header>
  );
}
