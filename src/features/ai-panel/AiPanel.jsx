import { useState } from 'react'
import { HEALTH_DISCLAIMER } from '../../data/disclaimers.js'
import { CLIENT_CODES } from '../../ai/aiClient.js'

export const AI_PANEL_TITLE = 'AI explanations'
export const ACTUAL_AIR_QUALITY_LABEL = 'Actual air quality'
export const SIMULATED_STRATEGY_LABEL = 'Simulated strategy'
export const ILLUSTRATIVE_LABEL = 'Illustrative, fictional simulation'
export const MOCK_EXPLANATION_LABEL = 'Mock explanation'
export const MOCK_MISSION_LABEL = 'Mock mission'
export const AI_GENERATED_LABEL = 'AI-generated'
export const EARLIER_SELECTIONS_LABEL = 'Based on earlier selections'
export const AI_LOADING_TEXT = 'Asking the AI service. The mock text stays visible.'
export const AI_UNAVAILABLE_TEXT = 'AI unavailable, showing mock text.'
export const AI_BUDGET_TEXT = 'AI requests are paused for this session, showing mock text.'
export const NO_READING_TEXT = 'Load a reading to see an explanation of the actual air quality.'
export const STRATEGY_HINT_TEXT = 'Press "Explain my strategy" to explain what you have deployed.'
export const MISSION_HINT_TEXT = 'Press "Generate mission" for a real-world action linked to your largest deployed intervention.'
export const MISSION_DISABLED_TEXT = 'Deploy at least one intervention to generate a mission.'
export const AI_INTRO_TEXT =
  'Plain-language text only. It never changes a number. It shows mock text unless a valid AI answer arrives.'

const BADGE = 'inline-block rounded border border-current px-2 py-0.5 text-xs font-semibold text-slate-100'
const BUTTON =
  'min-h-[44px] rounded border-2 border-slate-300 px-3 py-1 text-sm font-semibold text-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-white'

const failureNote = (code) => (code === CLIENT_CODES.BUDGET ? AI_BUDGET_TEXT : AI_UNAVAILABLE_TEXT)

function ProvenanceBadge({ source, mockLabel }) {
  return (
    <span data-testid="ai-provenance" data-source={source} className={`${BADGE} border-solid`}>
      {source === 'ai' ? AI_GENERATED_LABEL : mockLabel}
    </span>
  )
}

function RequestStatus({ loading, failureCode, testId }) {
  if (loading) {
    return (
      <p data-testid={`${testId}-loading`} className="mt-2 text-sm text-slate-200">
        <span aria-hidden="true" className="inline-block motion-safe:animate-pulse">
          ◌{' '}
        </span>
        {AI_LOADING_TEXT}
      </p>
    )
  }
  if (failureCode) {
    return (
      <p data-testid={`${testId}-status`} className="mt-2 text-sm text-slate-200">
        {failureNote(failureCode)}
      </p>
    )
  }
  return null
}

function EarlierMarker({ onRegenerate, regenerateLabel, testId }) {
  return (
    <div className="mt-2 flex flex-wrap items-center gap-2">
      <span data-testid={`${testId}-earlier`} className={`${BADGE} border-dashed`}>
        {EARLIER_SELECTIONS_LABEL}
      </span>
      <button type="button" className={BUTTON} onClick={onRegenerate}>
        {regenerateLabel}
      </button>
    </div>
  )
}

/**
 * Secondary, collapsible panel in the AI slot. Three separate areas (conditions, strategy, mission).
 * It adds no live region: the single battle caption stays the only one.
 * @param {{ai:object, view:object}} props
 *   ai: return value of useExplanations. view: Air Quality view-model (data-type label and static health text).
 */
export default function AiPanel({ ai, view }) {
  const [open, setOpen] = useState(true)
  const { conditions, strategy, mission, canGenerateMission } = ai
  const aqi = view?.aqi?.kind === 'value' ? view.aqi : null
  const onGenerate = () => {
    if (canGenerateMission) ai.generateMission()
  }

  return (
    <div data-testid="ai-panel" className="rounded-lg border-2 border-solid border-slate-600 bg-slate-900 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-bold text-white">{AI_PANEL_TITLE}</h2>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="ai-panel-content"
          className={BUTTON}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? 'Hide AI explanations' : 'Show AI explanations'}
        </button>
      </div>
      <div id="ai-panel-content" hidden={!open} className="mt-3 space-y-5">
        <p className="text-sm text-slate-200">{AI_INTRO_TEXT}</p>

        <section aria-labelledby="ai-conditions-heading" aria-busy={conditions.loading === true} data-testid="ai-conditions">
          <h3 id="ai-conditions-heading" className="text-lg font-semibold text-white">
            Conditions explanation
          </h3>
          <div className="mt-1 flex flex-wrap gap-2">
            <span data-testid="ai-conditions-label" className={`${BADGE} border-solid`}>
              {ACTUAL_AIR_QUALITY_LABEL}
            </span>
            {conditions.available && view?.dataType && (
              <span data-testid="ai-conditions-data-type" className={`${BADGE} border-solid`}>
                {view.dataType.label}
              </span>
            )}
            {conditions.available && <ProvenanceBadge source={conditions.source} mockLabel={MOCK_EXPLANATION_LABEL} />}
          </div>
          {conditions.available ? (
            <>
              <p data-testid="ai-conditions-text" className="mt-2 text-sm text-slate-100">
                {conditions.text}
              </p>
              <RequestStatus loading={conditions.loading} failureCode={conditions.failureCode} testId="ai-conditions" />
              {aqi?.healthText && (
                <p data-testid="ai-health-text" className="mt-2 text-sm text-slate-100">
                  {aqi.healthText} {HEALTH_DISCLAIMER}
                </p>
              )}
            </>
          ) : (
            <p data-testid="ai-conditions-empty" className="mt-2 text-sm text-slate-200">
              {NO_READING_TEXT}
            </p>
          )}
        </section>

        <section aria-labelledby="ai-strategy-heading" aria-busy={strategy?.loading === true} data-testid="ai-strategy">
          <h3 id="ai-strategy-heading" className="text-lg font-semibold text-white">
            Strategy explanation
          </h3>
          <div className="mt-1 flex flex-wrap gap-2">
            <span data-testid="ai-strategy-label" className={`${BADGE} border-dashed`}>
              {SIMULATED_STRATEGY_LABEL}
            </span>
            <span className={`${BADGE} border-dashed`}>{ILLUSTRATIVE_LABEL}</span>
            {strategy && <ProvenanceBadge source={strategy.source} mockLabel={MOCK_EXPLANATION_LABEL} />}
          </div>
          {strategy ? (
            <>
              <p data-testid="ai-strategy-text" className="mt-2 text-sm text-slate-100">
                {strategy.text}
              </p>
              <RequestStatus loading={strategy.loading} failureCode={strategy.failureCode} testId="ai-strategy" />
              {strategy.isEarlier && (
                <EarlierMarker testId="ai-strategy" regenerateLabel="Regenerate strategy explanation" onRegenerate={ai.explainStrategy} />
              )}
            </>
          ) : (
            <p data-testid="ai-strategy-hint" className="mt-2 text-sm text-slate-200">
              {STRATEGY_HINT_TEXT}
            </p>
          )}
          <button type="button" data-testid="explain-strategy" className={`mt-2 ${BUTTON}`} onClick={ai.explainStrategy}>
            Explain my strategy
          </button>
        </section>

        <section aria-labelledby="ai-mission-heading" aria-busy={mission?.loading === true} data-testid="ai-mission">
          <h3 id="ai-mission-heading" className="text-lg font-semibold text-white">
            Mission
          </h3>
          <div className="mt-1 flex flex-wrap gap-2">
            <span className={`${BADGE} border-dashed`}>Real-world action, no pollution numbers</span>
            {mission && <ProvenanceBadge source={mission.source} mockLabel={MOCK_MISSION_LABEL} />}
          </div>
          {mission ? (
            <>
              <div data-testid="ai-mission-text" className="mt-2 text-sm text-slate-100">
                <p className="font-semibold">{mission.mission.title}</p>
                <p>{mission.mission.description}</p>
                <p>Action within 7 days: {mission.mission.action}</p>
              </div>
              <RequestStatus loading={mission.loading} failureCode={mission.failureCode} testId="ai-mission" />
              {mission.isEarlier && (
                <EarlierMarker testId="ai-mission" regenerateLabel="Regenerate mission" onRegenerate={onGenerate} />
              )}
            </>
          ) : (
            <p data-testid="ai-mission-hint" className="mt-2 text-sm text-slate-200">
              {MISSION_HINT_TEXT}
            </p>
          )}
          <button
            type="button"
            data-testid="generate-mission"
            aria-disabled={canGenerateMission ? undefined : 'true'}
            aria-describedby={canGenerateMission ? undefined : 'ai-mission-disabled'}
            className={`mt-2 ${BUTTON} ${canGenerateMission ? '' : 'cursor-not-allowed opacity-70'}`}
            onClick={onGenerate}
          >
            Generate mission
          </button>
          {!canGenerateMission && (
            <p id="ai-mission-disabled" data-testid="ai-mission-disabled" className="mt-2 text-sm text-slate-200">
              {MISSION_DISABLED_TEXT}
            </p>
          )}
        </section>
      </div>
    </div>
  )
}
