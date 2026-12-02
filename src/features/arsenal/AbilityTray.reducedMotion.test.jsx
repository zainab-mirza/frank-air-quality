import { describe, it, expect, vi } from 'vitest'
import { render } from '@testing-library/react'
import AbilityTray from './AbilityTray.jsx'
import { INTERVENTIONS, DEFAULT_INTENSITY } from '../../data/interventions.js'

vi.mock('framer-motion', async (importOriginal) => ({ ...(await importOriginal()), useReducedMotion: () => true }))

describe('AbilityTray under reduced motion', () => {
  it('renders no cast pulse on a deployed card', () => {
    const selections = Object.fromEntries(INTERVENTIONS.map((i) => [i.id, { active: true, intensity: DEFAULT_INTENSITY }]))
    const deployed = { [INTERVENTIONS[0].id]: { intensity: DEFAULT_INTENSITY } }
    const { container } = render(
      <AbilityTray
        interventions={INTERVENTIONS}
        selections={selections}
        deployed={deployed}
        battleOver={false}
        stagedDiffersFromDeployed={false}
        onToggle={() => {}}
        onIntensityChange={() => {}}
        onDeploy={() => {}}
        onWithdraw={() => {}}
      />,
    )
    expect(container.querySelector('[data-card-state="deployed"]')).not.toBeNull()
    expect(container.querySelector('[data-cast-pulse]')).toBeNull()
  })
})
