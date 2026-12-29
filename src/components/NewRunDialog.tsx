import { useEffect, useState, type FormEvent } from 'react';
import { NEED_KEYS } from '../game/actions';
import { ACTOR_IDS, actorName } from '../game/characters';
import { SCENARIOS } from '../game/scenarios';
import type { ScenarioDef } from '../game/scenarios';
import type { NeedKey, ScenarioId } from '../game/types';
import { Icon } from '../ui/Icon';
import { NEED_LABEL } from '../ui/format';

interface NewRunDialogProps {
  currentScenarioId: ScenarioId;
  currentSeed: string;
  onClose: () => void;
  onStart: (scenarioId: ScenarioId, seed: string) => void;
}

function makeRandomSeed(): string {
  try {
    const values = new Uint32Array(1);
    crypto.getRandomValues(values);
    return `room-4b-${values[0].toString(36)}`;
  } catch {
    return `room-4b-${Math.random().toString(36).slice(2, 8)}`;
  }
}

function scenarioChips(scenario: ScenarioDef): string[] {
  const chips: string[] = [];
  for (const actor of ACTOR_IDS) {
    const needs = scenario.needs[actor] as unknown as Record<NeedKey, number>;
    const parts = NEED_KEYS[actor].map((key) => `${NEED_LABEL[key]} ${needs[key]}`);
    chips.push(`${actorName(actor)}: ${parts.join(' · ')}`);
  }
  for (const actor of ACTOR_IDS) {
    const memory = scenario.memories[actor];
    if (memory.grudge > 0 || memory.warmth > 0) {
      const parts: string[] = [];
      if (memory.grudge > 0) parts.push(`grudge ${memory.grudge}`);
      if (memory.warmth > 0) parts.push(`warmth ${memory.warmth}`);
      chips.push(`${actorName(actor)} starts with ${parts.join(', ')}`);
    }
  }
  return chips;
}

export function NewRunDialog({ currentScenarioId, currentSeed, onClose, onStart }: NewRunDialogProps) {
  const [selected, setSelected] = useState<ScenarioId>(currentScenarioId);
  const [seedInput, setSeedInput] = useState('');

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const seed = seedInput.trim() || makeRandomSeed();
    onStart(selected, seed);
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="new-run-title">
        <div className="modal-head">
          <div>
            <p className="eyebrow">Start over</p>
            <h2 id="new-run-title">Pick a new run</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close new run dialog">
            <Icon name="close" size={19} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <fieldset className="scenario-fieldset">
            <legend>Scenario</legend>
            <div className="scenario-list" role="radiogroup" aria-label="Scenario">
              {SCENARIOS.map((scenario) => {
                const active = selected === scenario.id;
                return (
                  <button
                    key={scenario.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    className={`scenario-option ${active ? 'is-active' : ''}`}
                    onClick={() => setSelected(scenario.id)}
                  >
                    <span className="scenario-radio" aria-hidden="true" />
                    <span className="scenario-copy">
                      <span className="scenario-top">
                        <strong>{scenario.name}</strong>
                        <em>{scenario.tagline}</em>
                      </span>
                      <span className="scenario-desc">{scenario.description}</span>
                      <span className="scenario-chips">
                        {scenarioChips(scenario).map((chip) => (
                          <span className="scenario-chip" key={chip}>
                            {chip}
                          </span>
                        ))}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </fieldset>

          <label className="seed-field" htmlFor="seed-input">
            <span className="seed-label">
              Seed <small>optional</small>
            </span>
            <input
              id="seed-input"
              type="text"
              value={seedInput}
              onChange={(event) => setSeedInput(event.target.value)}
              placeholder="Leave blank for a random seed"
              maxLength={48}
              autoComplete="off"
              spellCheck={false}
            />
          </label>
          <p className="modal-hint">
            Same scenario, seed, and button presses give the same run. The current run is {actorName('dex')} and{' '}
            {actorName('vera')} with seed <code>{currentSeed}</code>. A new run starts on Day 1 at 1× speed, running.
          </p>

          <div className="modal-actions">
            <button type="button" className="btn btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn--primary">
              <Icon name="play" size={14} />
              <span>Start new run</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
