import { NEED_KEYS } from '../game/actions';
import { ACTOR_IDS, CHARACTERS, actorName, otherActor } from '../game/characters';
import {
  careWeight,
  getLayoffShiftsLeft,
  getMoods,
  latestEvent,
  shiftTime,
  signed,
} from '../game/engine';
import type { ActorId, GameState, NeedKey } from '../game/types';
import { NEED_COLOR, NEED_LABEL, needDescriptor } from '../ui/format';

interface InspectorProps {
  state: GameState;
  actor: ActorId;
  onSelect: (actor: ActorId) => void;
}

function eventWhen(day: number, shift: number): string {
  if (day <= 0) return 'Before Day 1';
  return `Day ${day} · ${shiftTime(shift)}`;
}

function memoryStatus(state: GameState, actor: ActorId): string {
  const memory = state.memories[actor];
  if (actor === 'dex') {
    const layoff = getLayoffShiftsLeft(state);
    if (layoff > 0) {
      return `Laying off pranks now: ${layoff} more ${layoff === 1 ? 'shift' : 'shifts'} of warmth from ${actorName('vera')}.`;
    }
    const last = latestEvent(memory);
    if (last && last.warmthIntent > 0) {
      return 'The warmth has cooled. Pranks are back on the table.';
    }
    return 'No layoff active. Pranks are available.';
  }

  if (memory.grudge > 0) {
    return `Grudge adds +${memory.grudge * 8} to File complaint right now.`;
  }
  return 'No grudge pull on complaints right now.';
}

export function Inspector({ state, actor, onSelect }: InspectorProps) {
  const config = CHARACTERS[actor];
  const other = otherActor(actor);
  const otherName = actorName(other);
  const memory = state.memories[actor];
  const moods = getMoods(state, actor);
  const layoff = getLayoffShiftsLeft(state);
  const needValues = state.needs[actor] as unknown as Record<NeedKey, number>;
  const recentEvents = [...memory.events].reverse().slice(0, 4);
  const carePercent = Math.round(careWeight(memory) * 100);
  const layoffActive = actor === 'dex' && layoff > 0;

  return (
    <section className="panel inspector" aria-label={`${actorName(actor)} inspector`}>
      <div className="inspector-head">
        <div>
          <p className="eyebrow">Click a character, or switch here</p>
          <h2 className="section-title">Inside their head</h2>
        </div>
        <div className="actor-tabs" role="tablist" aria-label="Choose who to inspect">
          {ACTOR_IDS.map((id) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={`actor-tab-${id}`}
              aria-selected={actor === id}
              className={`actor-tab ${actor === id ? 'is-active' : ''}`}
              onClick={() => onSelect(id)}
            >
              <span className="actor-dot" style={{ background: CHARACTERS[id].accent }} />
              {actorName(id)}
            </button>
          ))}
        </div>
      </div>

      <div className="profile" role="tabpanel" aria-labelledby={`actor-tab-${actor}`}>
        <div
          className="portrait"
          style={{ background: config.accentSoft, borderColor: config.accent, color: config.inkOnAccent }}
          aria-hidden="true"
        >
          {config.name.slice(0, 1).toUpperCase()}
        </div>
        <div className="profile-copy">
          <div className="profile-name-row">
            <h3>{config.name}</h3>
            <span className="role-tag">{config.role}</span>
          </div>
          <p className="profile-blurb">{config.blurb}</p>
          <div className="mood-list" aria-label="Current moods">
            {moods.map((mood) => (
              <span key={mood} className="mood-chip">
                {mood}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="needs-block" aria-label="Needs">
        {NEED_KEYS[actor].map((key) => {
          const value = needValues[key];
          return (
            <div className="need-row" key={key}>
              <div className="need-top">
                <span className="need-name">{NEED_LABEL[key]}</span>
                <span className="need-state">
                  {needDescriptor(value)} <strong>{value}</strong>
                </span>
              </div>
              <div
                className="need-track"
                role="meter"
                aria-label={`${config.name}'s ${NEED_LABEL[key]}`}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={value}
              >
                <span
                  className="need-fill"
                  style={{ width: `${value}%`, background: NEED_COLOR[key] }}
                />
              </div>
            </div>
          );
        })}
      </div>

      <div className={`memory-block ${layoffActive ? 'is-warm' : ''}`}>
        <div className="memory-head">
          <div>
            <p className="eyebrow">Memory</p>
            <h4>
              {config.name}&rsquo;s view of {otherName}
            </h4>
          </div>
          <span className="memory-cool" title="After every shift, both grudge and warmth drop by 1 point.">
            cools 1 / shift
          </span>
        </div>

        <div className="pip-row">
          <span className="pip-label">Grudge</span>
          <span className="pips" aria-label={`${memory.grudge} of 5 grudge`}>
            {Array.from({ length: 5 }, (_, index) => (
              <span key={index} className={`pip pip--grudge ${index < memory.grudge ? 'is-on' : ''}`} />
            ))}
          </span>
          <span className="pip-value">{memory.grudge} / 5</span>
        </div>
        <div className="pip-row">
          <span className="pip-label">Warmth</span>
          <span className="pips" aria-label={`${memory.warmth} of 5 warmth`}>
            {Array.from({ length: 5 }, (_, index) => (
              <span key={index} className={`pip pip--warmth ${index < memory.warmth ? 'is-on' : ''}`} />
            ))}
          </span>
          <span className="pip-value">{memory.warmth} / 5</span>
        </div>

        <div className="memory-effect">
          {actor === 'dex' ? (
            <p>
              <strong>Pranks:</strong> +3 pull per grudge, -7 per warmth. A warm act from {otherName} switches
              pranks off for two shifts.
            </p>
          ) : (
            <p>
              <strong>Complaints:</strong> +8 pull per grudge, -2 per warmth. Filing one vents 2 of her own
              grudge.
            </p>
          )}
          <p className="memory-status">{memoryStatus(state, actor)}</p>
          <p className="memory-care">
            Care for {otherName}&rsquo;s needs: {carePercent}% of each need change counts in the score.
          </p>
        </div>
      </div>

      <div className="memory-events">
        <div className="memory-events-head">
          <h5>Recent memories</h5>
          <span>newest first</span>
        </div>
        {recentEvents.length === 0 ? (
          <p className="empty-note">Nothing yet. The first move will stick.</p>
        ) : (
          <ol className="event-list">
            {recentEvents.map((event) => {
              const tone = event.grudge > 0 || event.warmth < 0 ? 'grudge' : 'warmth';
              const atLimit = event.grudge === 0 && event.warmth === 0;
              return (
                <li className="event-item" key={event.id}>
                  <span className={`event-dot event-dot--${tone}`} aria-hidden="true" />
                  <div className="event-copy">
                    <p className="event-text">{event.text}</p>
                    <div className="event-meta">
                      <span className="event-when">{eventWhen(event.day, event.shift)}</span>
                      {event.grudge !== 0 && (
                        <span className="delta-chip delta-chip--grudge">grudge {signed(event.grudge)}</span>
                      )}
                      {event.warmth !== 0 && (
                        <span className="delta-chip delta-chip--warmth">warmth {signed(event.warmth)}</span>
                      )}
                      {atLimit && <span className="delta-chip delta-chip--limit">at the limit</span>}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}
