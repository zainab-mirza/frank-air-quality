import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'
import { INTERVENTIONS } from './data/interventions.js'

const { deploySpy } = vi.hoisted(() => ({ deploySpy: vi.fn() }))

// Wrap the real hook so the real reducer still runs, and record what App passes to deploy().
vi.mock('./hooks/useDeployment.js', async (importOriginal) => {
  const actual = await importOriginal()
  return {
    ...actual,
    useDeployment: () => {
      const hook = actual.useDeployment()
      return {
        ...hook,
        deploy: (...args) => {
          deploySpy(...args)
          return hook.deploy(...args)
        },
      }
    },
  }
})

const toggleOf = (name) => screen.getByRole('switch', { name: new RegExp(name) })
const sliderOf = (name) => screen.getByRole('slider', { name: new RegExp(name) })
const deployOf = (name) => screen.getByRole('button', { name: new RegExp(`^Deploy ${name}`) })

describe('Deploy handler contract', () => {
  beforeEach(() => deploySpy.mockClear())

  it('passes { selected, defeated } from the lookahead on the would-be deployed set', async () => {
    const user = userEvent.setup()
    render(<App />)
    const ids = ['trafficReduction', 'constructionDust', 'wasteBurning', 'cleanerEnergy', 'industrialControls']
    const items = ids.map((id) => INTERVENTIONS.find((i) => i.id === id))

    for (const { name } of items) {
      await user.click(toggleOf(name))
      fireEvent.change(sliderOf(name), { target: { value: '100' } })
    }
    // Staging alone calls nothing.
    expect(deploySpy).not.toHaveBeenCalled()

    for (const { name } of items) await user.click(deployOf(name))

    expect(deploySpy.mock.calls.map((c) => [c[0], c[1], c[2]])).toEqual([
      ['trafficReduction', 100, { selected: true, defeated: false }],
      ['constructionDust', 100, { selected: true, defeated: false }],
      ['wasteBurning', 100, { selected: true, defeated: false }],
      ['cleanerEnergy', 100, { selected: true, defeated: false }],
      // Only the would-be set (all five at 100, burden 12) is Minimal, and it is the Deploy being requested.
      ['industrialControls', 100, { selected: true, defeated: true }],
    ])
    expect(screen.getByTestId('battle-state').dataset.defeated).toBe('true')
  })

  it('does not call deploy for an ignored activation', async () => {
    const user = userEvent.setup()
    render(<App />)
    const { name } = INTERVENTIONS[0]
    await user.click(deployOf(name)) // not selected
    await user.click(toggleOf(name))
    await user.click(deployOf(name))
    await user.click(deployOf(name)) // same intensity
    expect(deploySpy).toHaveBeenCalledTimes(1)
    expect(deploySpy.mock.calls[0][2]).toEqual({ selected: true, defeated: false })
  })
})
