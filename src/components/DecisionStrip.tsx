import { ACTION_BY_ID } from '../game/actions';
import { ACTOR_IDS, CHARACTERS, actorName, otherActor } from '../game/characters';
import type { ActorId, GameState } from '../game/types';
import { Icon } from '../ui/Icon';
import { formatScore, rankReasons, reasonTone, valueTone } from '../ui/format';

interface DecisionStripProps {
  state: GameState;
}

function layoffLine(actor: ActorId, shifts: number): string {
  const otherName = actorName(otherActor(actor));
  return `Pranks off: ${shifts} more ${shifts === 1 ? 'shift' : 'shifts'} of warmth from ${otherName}.`;
}

export function DecisionStrip({ state }: DecisionStripProps) {
  return (
    <section className="panel decision-panel" aria-label="Why they chose it">
      <div className="section-head">
        <div>
          <p className="eyebrow">The read on the room</p>
          <h2 className="section-title">Why they chose it</h2>
        </div>
        <p className="section-note">Both pick at once. Needs set the pull; memory tips the scale.</p>
      </div>

      <div className="decision-grid">
        {ACTOR_IDS.map((actor) => {
          const decision = state.lastDecisions[actor];
          if (!decision) {
            return (
              <article key={actor} className={`decision-card decision-card--${actor} is-waiting`}>
                <div className="decision-top">
                  <span className="actor-dot" style={{ background: CHARACTERS[actor].accent }} />
                  <span className="decision-who">{actorName(actor)}</span>
                  <span className="decision-when">is deciding…</span>
                </div>
                <p className="decision-wait">
                  {state.shift === 0 ? 'A new day is starting. The first choice is coming up.' : 'Waiting for the next shift.'}
                </p>
              </article>
            );
          }

          const action = ACTION_BY_ID[decision.actionId];
          const topReasons = rankReasons(decision.reasons, 4);

          return (
            <article key={actor} className={`decision-card decision-card--${actor}`}>
              <div className="decision-top">
                <span className="actor-dot" style={{ background: CHARACTERS[actor].accent }} />
                <span className="decision-who">{actorName(actor)} chose</span>
                <span className="decision-score" title="Total score for the winning action. Hover the chips to see the pieces.">
                  {formatScore(decision.score)}
                </span>
              </div>
              <h3 className="decision-action">{action.label}</h3>

              {actor === 'dex' && decision.layoffShiftsLeft > 0 && (
                <p className="layoff-note">
                  <Icon name="heart" size={14} />
                  <span>{layoffLine(actor, decision.layoffShiftsLeft)}</span>
                </p>
              )}

              <div className="reason-list" aria-label="Score pieces">
                {topReasons.map((reason) => (
                  <span key={`${reason.kind}-${reason.label}`} className={reasonTone(reason.kind)} title={reason.label}>
                    <span className="reason-label">{reason.label}</span>
                    <strong className={valueTone(reason.value)}>{formatScore(reason.value)}</strong>
                  </span>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
