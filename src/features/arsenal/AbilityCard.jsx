import { useRef } from 'react'
import { motion } from 'framer-motion'
import { useReducedMotionPreference } from '../../hooks/useReducedMotionPreference.js'
import Toggle from '../../components/Toggle.jsx'
import IntensitySlider from '../../components/IntensitySlider.jsx'
import { getDeploymentStatusText } from '../../hooks/useDeployment.js'
import { getAbilityFlavour } from '../../data/abilityFlavour.js'
import RuneFrame from './RuneFrame.jsx'
import AbilitySigil from './AbilitySigil.jsx'
import {
  ABILITY_PALETTE,
  ABILITY_ACCENT_TOKEN_BY_ID,
  ABILITY_TYPOGRAPHY,
  ABILITY_MOTION,
  getAbilityStateFrame,
} from './abilityTheme.js'

const ICONS = {
  bus: '🚌',
  construction: '🏗️',
  flame: '🔥',
  sun: '☀️',
  factory: '🏭',
  tree: '🌳',
}

export const DEPLOY_REASONS = {
  battleOver: 'The fictional battle is over.',
  unavailable: 'This ability is unavailable.',
  notSelected: 'Turn this intervention on to deploy it.',
  zeroIntensity: 'Set an intensity above 0 to deploy.',
  sameIntensity: 'Already deployed at this intensity.',
}
export const WITHDRAW_REASONS = {
  battleOver: 'The fictional battle is over.',
  unavailable: 'This ability is unavailable.',
  notDeployed: 'Not deployed, so there is nothing to withdraw.',
}

/** Visible state text per card state. Keyed by state, never by intervention. */
export const ABILITY_STATE_TEXT = {
  notStaged: 'Not selected',
  staged: 'Staged',
  deployed: 'Deployed',
  deployedStagedChange: 'Deployed, staged change not applied',
  battleOver: 'Battle over',
  unavailable: 'Unavailable',
}

/** Glyph per `iconCue` token from the state frame tokens (decorative, the text carries the meaning). */
export const ABILITY_ICON_CUE_GLYPH = {
  'empty-seal': '◌',
  'pencil-rune': '✎',
  sealed: '✦',
  'warning-rune': '⚠',
  'fading-seal': '◌',
  padlock: '🔒',
  'crossed-seal': '⊘',
}

/**
 * Card state from the staged selection and the deployed entry. Same rule as the status text:
 * a staged change only shows while the ability is selected and its intensity differs.
 * Precedence: unavailable, battle over, deployed (with or without staged change), staged, not selected.
 */
export function getAbilityCardState({ active, intensity, deployedEntry, battleOver = false, unavailable = false }) {
  if (unavailable) return 'unavailable'
  if (battleOver) return 'battleOver'
  if (deployedEntry) return active && intensity !== deployedEntry.intensity ? 'deployedStagedChange' : 'deployed'
  return active ? 'staged' : 'notStaged'
}

/** Why Deploy does not apply, or null when it does. Mirrors the reducer's ignore rules. */
export function getDeployBlockReason({ active, intensity, deployedEntry, battleOver, unavailable = false }) {
  if (unavailable) return DEPLOY_REASONS.unavailable
  if (battleOver) return DEPLOY_REASONS.battleOver
  if (!active) return DEPLOY_REASONS.notSelected
  if (!(intensity > 0)) return DEPLOY_REASONS.zeroIntensity
  if (deployedEntry?.intensity === intensity) return DEPLOY_REASONS.sameIntensity
  return null
}

const BUTTON_BASE =
  'min-h-[44px] rounded border-2 px-3 py-2 text-sm font-semibold focus:outline-none focus-visible:ring-[3px] focus-visible:ring-[color:var(--ability-focus,#fde68a)]'

export default function AbilityCard({
  intervention,
  selection,
  deployedEntry,
  battleOver = false,
  unavailable = false,
  battleOverTextId,
  onToggle,
  onIntensityChange,
  onDeploy,
  onWithdraw,
}) {
  const reduceMotion = useReducedMotionPreference()
  const deployRef = useRef(null)
  const { id, name, description, icon } = intervention
  const { active, intensity } = selection
  const locked = battleOver || unavailable
  const lockTextId = unavailable ? `${id}-unavailable` : battleOverTextId

  const state = getAbilityCardState({ active, intensity, deployedEntry, battleOver, unavailable })
  const frame = getAbilityStateFrame(state)
  const accent = ABILITY_PALETTE[ABILITY_ACCENT_TOKEN_BY_ID[id]] ?? ABILITY_PALETTE.frame
  const flavour = getAbilityFlavour(id)

  const deployReason = getDeployBlockReason({ active, intensity, deployedEntry, battleOver, unavailable })
  const withdrawReason = unavailable
    ? WITHDRAW_REASONS.unavailable
    : battleOver
      ? WITHDRAW_REASONS.battleOver
      : deployedEntry
        ? null
        : WITHDRAW_REASONS.notDeployed
  const deployReasonId = `${id}-deploy-reason`
  const withdrawReasonId = `${id}-withdraw-reason`
  const statusText = getDeploymentStatusText(deployedEntry, selection)
  const isDeployed = Boolean(deployedEntry)
  const transitionMs = reduceMotion ? ABILITY_MOTION.reducedMotionStateChangeMs : ABILITY_MOTION.withdrawFadeMs

  const handleDeploy = () => {
    if (deployReason) return
    onDeploy()
  }
  const handleWithdraw = () => {
    if (withdrawReason) return
    onWithdraw()
    // The Withdraw control becomes not applicable, so move focus to this card's Deploy control.
    deployRef.current?.focus()
  }

  const deployStyle = deployReason
    ? { borderStyle: 'dashed', borderColor: ABILITY_PALETTE.frameMuted, color: ABILITY_PALETTE.inkMuted }
    : { borderStyle: 'solid', borderColor: ABILITY_PALETTE.glow, backgroundColor: ABILITY_PALETTE.glow, color: ABILITY_PALETTE.night }
  const withdrawStyle = withdrawReason
    ? { borderStyle: 'dashed', borderColor: ABILITY_PALETTE.frameMuted, color: ABILITY_PALETTE.inkMuted }
    : { borderStyle: 'solid', borderColor: ABILITY_PALETTE.frame, color: ABILITY_PALETTE.ink }

  return (
    <li
      data-testid={`card-${id}`}
      data-card-state={state}
      className="relative min-w-[14rem] shrink-0 basis-[85%] snap-start scroll-mx-3 rounded-lg p-4 hover:brightness-110 focus-within:ring-[3px] focus-within:ring-[color:var(--ability-focus,#fde68a)] md:min-w-0 md:basis-auto"
      style={{
        backgroundColor: ABILITY_PALETTE.surface,
        color: ABILITY_PALETTE.ink,
        transition: `filter ${transitionMs}ms`,
      }}
    >
      <RuneFrame state={state} />
      {!reduceMotion && isDeployed && (
        <motion.div
          key={`cast-${deployedEntry.intensity}`}
          aria-hidden="true"
          data-cast-pulse="true"
          className="pointer-events-none absolute inset-0 rounded-lg"
          style={{ boxShadow: `0 0 12px ${ABILITY_PALETTE.glow}` }}
          initial={{ opacity: 0.9 }}
          animate={{ opacity: 0 }}
          transition={{ duration: ABILITY_MOTION.castPulseMs / 1000 }}
        />
      )}
      <div className="relative z-10">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            data-testid={`emblem-${id}`}
            className="relative inline-flex h-14 w-14 shrink-0 items-center justify-center"
          >
            <AbilitySigil interventionId={id} state={state} size={56} className="absolute inset-0" />
            <span
              className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-xl"
              style={{ backgroundColor: ABILITY_PALETTE.night, border: `1px solid ${accent}` }}
            >
              {ICONS[icon] ?? '✨'}
            </span>
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="break-words text-base font-semibold" style={ABILITY_TYPOGRAPHY.heading}>
              {name}
            </h3>
            <p className="mt-1 text-sm" style={{ color: ABILITY_PALETTE.ink }}>
              {description}
            </p>
            {flavour && (
              <p
                data-testid={`flavour-${id}`}
                className="mt-1"
                style={{
                  color: accent,
                  fontStyle: ABILITY_TYPOGRAPHY.flavour.fontStyle,
                  fontVariant: ABILITY_TYPOGRAPHY.flavour.fontVariant,
                  fontSize: ABILITY_TYPOGRAPHY.flavour.minFontSizePx,
                }}
              >
                {flavour}
              </p>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span
            data-testid={`state-${id}`}
            data-border-style={frame.borderStyle}
            className="inline-flex items-center gap-1 rounded px-2 py-1 text-xs font-semibold"
            style={{ borderStyle: frame.borderStyle, borderWidth: 1, borderColor: ABILITY_PALETTE[frame.colorToken], color: ABILITY_PALETTE.ink }}
          >
            <span aria-hidden="true" data-icon-cue={frame.iconCue}>
              {ABILITY_ICON_CUE_GLYPH[frame.iconCue]}
            </span>
            <span>{ABILITY_STATE_TEXT[state]}</span>
          </span>
          <Toggle
            checked={active}
            onChange={onToggle}
            label={`${name} toggle`}
            ariaDisabled={locked}
            describedBy={lockTextId}
          />
        </div>

        <div className="mt-2 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <IntensitySlider
              value={intensity}
              disabled={!active && !locked}
              ariaDisabled={locked}
              describedBy={lockTextId}
              onChange={onIntensityChange}
              label={`${name} intensity`}
            />
          </div>
          <span data-testid={`intensity-value-${id}`} className="w-12 text-right text-sm font-medium tabular-nums">
            {intensity}%
          </span>
        </div>

        <p
          data-testid={`status-${id}`}
          data-deployed={isDeployed ? 'true' : 'false'}
          className={`mt-2 inline-flex items-center gap-2 rounded border-2 px-2 py-1 text-sm ${
            isDeployed ? 'border-solid' : 'border-dashed'
          }`}
          style={{ borderColor: isDeployed ? ABILITY_PALETTE.frame : ABILITY_PALETTE.frameMuted, color: ABILITY_PALETTE.ink }}
        >
          <span aria-hidden="true">{isDeployed ? '✔' : '○'}</span>
          <span>{statusText}</span>
        </p>

        <div className="mt-3 flex flex-wrap gap-2">
          <button
            ref={deployRef}
            type="button"
            aria-label={`Deploy ${name} at ${intensity} percent`}
            aria-disabled={deployReason ? 'true' : undefined}
            aria-describedby={deployReason ? deployReasonId : undefined}
            onClick={handleDeploy}
            className={`${BUTTON_BASE} flex-1 ${deployReason ? 'cursor-not-allowed' : ''}`}
            style={deployStyle}
          >
            <span aria-hidden="true">✦ </span>Deploy
          </button>
          <button
            type="button"
            aria-label={`Withdraw ${name}`}
            aria-disabled={withdrawReason ? 'true' : undefined}
            aria-describedby={withdrawReason ? withdrawReasonId : undefined}
            onClick={handleWithdraw}
            className={`${BUTTON_BASE} ${withdrawReason ? 'cursor-not-allowed' : ''}`}
            style={withdrawStyle}
          >
            Withdraw
          </button>
        </div>
        {unavailable && (
          <p id={lockTextId} data-testid={`unavailable-${id}`} className="mt-1 text-xs" style={{ color: ABILITY_PALETTE.inkMuted }}>
            {DEPLOY_REASONS.unavailable}
          </p>
        )}
        {deployReason && (
          <p id={deployReasonId} data-testid={`deploy-reason-${id}`} className="mt-1 text-xs" style={{ color: ABILITY_PALETTE.inkMuted }}>
            {deployReason}
          </p>
        )}
        {withdrawReason && (
          <p id={withdrawReasonId} data-testid={`withdraw-reason-${id}`} className="mt-1 text-xs" style={{ color: ABILITY_PALETTE.inkMuted }}>
            {withdrawReason}
          </p>
        )}
      </div>
    </li>
  )
}
