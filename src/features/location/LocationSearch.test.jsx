import { describe, it, expect, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import LocationSearch from './LocationSearch.jsx'
import UseMyLocationButton, { GEOLOCATION_MESSAGES } from './UseMyLocationButton.jsx'
import { SEARCH_MAX_LENGTH, SEARCH_MESSAGES, validateSearchText } from './searchValidation.js'

const PUNE = { name: 'Pune', region: 'Maharashtra', country: 'India', lat: 18.52, lon: 73.86 }
const PUNE_CANT = { name: 'Pune Cantonment', region: 'Maharashtra', country: 'India', lat: 18.5, lon: 73.88 }

function setup(search, onSelect = vi.fn()) {
  const user = userEvent.setup()
  render(<LocationSearch onSelect={onSelect} search={search} />)
  return { user, onSelect, input: screen.getByRole('combobox', { name: /search for a city/i }) }
}

describe('validateSearchText', () => {
  it.each([
    ['', SEARCH_MESSAGES.empty],
    ['   ', SEARCH_MESSAGES.empty],
    ['a', SEARCH_MESSAGES.tooShort],
    ['x'.repeat(SEARCH_MAX_LENGTH + 1), SEARCH_MESSAGES.tooLong],
    ['Pune<script>', SEARCH_MESSAGES.badCharacters],
    ['a;b', SEARCH_MESSAGES.badCharacters],
  ])('rejects %j', (text, message) => {
    expect(validateSearchText(text)).toEqual({ ok: false, message })
  })

  it('accepts names with accents, punctuation and other scripts, trimmed', () => {
    for (const q of ["Saint-Étienne", "St. John's", 'München', 'पुणे', 'Washington, D.C.']) {
      expect(validateSearchText(` ${q} `)).toEqual({ ok: true, query: q })
    }
  })
})

describe('LocationSearch combobox', () => {
  it('exposes the combobox pattern and shows an invalid-input message without sending a request', async () => {
    const search = vi.fn()
    const { user, input } = setup(search)
    expect(input).toHaveAttribute('aria-autocomplete', 'list')
    expect(input).toHaveAttribute('aria-expanded', 'false')
    await user.type(input, 'a{Enter}')
    expect(screen.getByTestId('location-message')).toHaveTextContent(SEARCH_MESSAGES.tooShort)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    await user.clear(input)
    await user.type(input, '<b>{Enter}')
    expect(screen.getByTestId('location-message')).toHaveTextContent(SEARCH_MESSAGES.badCharacters)
    await user.clear(input)
    await user.click(screen.getByRole('button', { name: 'Search' }))
    expect(screen.getByTestId('location-message')).toHaveTextContent(SEARCH_MESSAGES.empty)
    expect(search).not.toHaveBeenCalled()
  })

  it('shows a "no results" message and selects nothing', async () => {
    const search = vi.fn().mockResolvedValue({ ok: true, candidates: [] })
    const { user, input, onSelect } = setup(search)
    await user.type(input, 'Nowhereville{Enter}')
    await waitFor(() => expect(screen.getByTestId('location-message')).toHaveTextContent(/no results/i))
    expect(screen.getByTestId('location-message')).toHaveTextContent(/current location is unchanged/i)
    expect(onSelect).not.toHaveBeenCalled()
  })

  it('shows a non-blocking message when the search fails, and stays operable', async () => {
    const search = vi.fn().mockResolvedValueOnce({ ok: false, code: 'timeout' }).mockResolvedValueOnce({ ok: true, candidates: [PUNE] })
    const { user, input } = setup(search)
    await user.type(input, 'Pune{Enter}')
    await waitFor(() => expect(screen.getByTestId('location-message')).toHaveTextContent(SEARCH_MESSAGES.failed))
    await user.keyboard('{Enter}')
    expect(await screen.findByRole('option', { name: /Pune, Maharashtra, India/ })).toBeInTheDocument()
  })

  it('lists name, region and country for similar names and waits for the keyboard selection', async () => {
    const search = vi.fn().mockResolvedValue({ ok: true, candidates: [PUNE, PUNE_CANT] })
    const { user, input, onSelect } = setup(search)
    await user.type(input, 'Pune{Enter}')
    const options = await screen.findAllByRole('option')
    expect(options.map((o) => o.textContent)).toEqual(['Pune, Maharashtra, India', 'Pune Cantonment, Maharashtra, India'])
    expect(input).toHaveAttribute('aria-expanded', 'true')
    expect(onSelect).not.toHaveBeenCalled() // waits for the user

    await user.keyboard('{ArrowDown}{ArrowDown}')
    expect(input).toHaveAttribute('aria-activedescendant', options[1].id)
    expect(options[1]).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{ArrowUp}')
    expect(options[0]).toHaveAttribute('aria-selected', 'true')
    await user.keyboard('{ArrowDown}{Enter}')
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith(PUNE_CANT)
    expect(input).toHaveAttribute('aria-expanded', 'false')
    expect(input).toHaveValue('Pune Cantonment, Maharashtra, India')
  })

  it('Escape dismisses the list, and a click selects an option', async () => {
    const search = vi.fn().mockResolvedValue({ ok: true, candidates: [PUNE, PUNE_CANT] })
    const { user, input, onSelect } = setup(search)
    await user.type(input, 'Pune{Enter}')
    await screen.findAllByRole('option')
    await user.keyboard('{Escape}')
    expect(input).toHaveAttribute('aria-expanded', 'false')
    await user.keyboard('{ArrowDown}')
    expect(input).toHaveAttribute('aria-expanded', 'true')
    await user.click(screen.getAllByRole('option', { hidden: true })[0])
    expect(onSelect).toHaveBeenCalledWith(PUNE)
  })

  it('stays enabled while a search is in flight and ignores a superseded result', async () => {
    let resolveFirst
    const search = vi
      .fn()
      .mockImplementationOnce(() => new Promise((r) => (resolveFirst = r)))
      .mockResolvedValueOnce({ ok: true, candidates: [PUNE_CANT] })
    const { user, input } = setup(search)
    await user.type(input, 'Pune{Enter}')
    expect(input).toBeEnabled()
    expect(screen.getByTestId('location-message')).toHaveTextContent(SEARCH_MESSAGES.searching)
    await user.keyboard('{Enter}')
    await screen.findByRole('option', { name: /Pune Cantonment/ })
    resolveFirst({ ok: true, candidates: [PUNE] })
    await Promise.resolve()
    expect(screen.queryByRole('option', { name: /^Pune, Maharashtra/ })).toBeNull()
  })
})

describe('UseMyLocationButton', () => {
  it('does not request geolocation until the button is pressed, then rounds coordinates to 2 decimals', async () => {
    const getCurrentPosition = vi.fn((success) => success({ coords: { latitude: 18.520431, longitude: 73.856749 } }))
    const onLocated = vi.fn()
    const user = userEvent.setup()
    render(<UseMyLocationButton onLocated={onLocated} geolocation={{ getCurrentPosition }} />)
    expect(getCurrentPosition).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(getCurrentPosition).toHaveBeenCalledTimes(1)
    expect(onLocated).toHaveBeenCalledWith({ lat: 18.52, lon: 73.86 })
  })

  it.each([
    [1, GEOLOCATION_MESSAGES.denied],
    [2, GEOLOCATION_MESSAGES.unavailable],
    [3, GEOLOCATION_MESSAGES.timeout],
  ])('shows a non-blocking message for error code %i', async (code, message) => {
    const getCurrentPosition = vi.fn((_ok, fail) => fail({ code }))
    const onLocated = vi.fn()
    const user = userEvent.setup()
    render(<UseMyLocationButton onLocated={onLocated} geolocation={{ getCurrentPosition }} />)
    await user.click(screen.getByRole('button', { name: 'Use my location' }))
    expect(screen.getByTestId('geolocation-message')).toHaveTextContent(message)
    expect(onLocated).not.toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Use my location' })).toBeEnabled()
  })

  it('renders nothing when the browser has no geolocation', () => {
    const { container } = render(<UseMyLocationButton onLocated={vi.fn()} geolocation={null} />)
    expect(container).toBeEmptyDOMElement()
  })
})
