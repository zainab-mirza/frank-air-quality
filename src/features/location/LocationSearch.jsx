import { useEffect, useId, useRef, useState } from 'react'
import { geocode } from '../../providers/openMeteo/geocode.js'
import { candidateLabel, SEARCH_MESSAGES, validateSearchText } from './searchValidation.js'

const defaultSearch = (query, signal) => geocode(query, signal)

/**
 * City search following the ARIA combobox pattern (list autocomplete, editable input, listbox popup).
 * Always enabled. A search runs only on submit (Enter or the Search button), never per keystroke.
 * Arrow keys move through candidates, Enter selects, Escape dismisses.
 * @param {{onSelect:(candidate:object)=>void, search?:(query:string, signal:AbortSignal)=>Promise<object>}} props
 */
export default function LocationSearch({ onSelect, search = defaultSearch }) {
  const uid = useId()
  const inputId = `${uid}-input`
  const listId = `${uid}-list`
  const messageId = `${uid}-message`
  const [text, setText] = useState('')
  const [candidates, setCandidates] = useState([])
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const [message, setMessage] = useState('')
  const [invalid, setInvalid] = useState(false)
  const controllerRef = useRef(null)

  useEffect(() => () => controllerRef.current?.abort(), [])

  function abortPending() {
    controllerRef.current?.abort()
    controllerRef.current = null
  }

  function handleChange(event) {
    abortPending()
    setText(event.target.value)
    setCandidates([])
    setOpen(false)
    setActiveIndex(-1)
    setMessage('')
    setInvalid(false)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const checked = validateSearchText(text)
    if (!checked.ok) {
      abortPending()
      setCandidates([])
      setOpen(false)
      setInvalid(true)
      setMessage(checked.message)
      return
    }
    abortPending()
    const controller = new AbortController()
    controllerRef.current = controller
    setInvalid(false)
    setCandidates([])
    setOpen(false)
    setActiveIndex(-1)
    setMessage(SEARCH_MESSAGES.searching)
    let result
    try {
      result = await search(checked.query, controller.signal)
    } catch (error) {
      if (controller.signal.aborted || error?.name === 'AbortError') return
      result = { ok: false }
    }
    if (controller.signal.aborted) return
    if (!result?.ok) {
      setMessage(SEARCH_MESSAGES.failed)
      return
    }
    if (result.candidates.length === 0) {
      setMessage(SEARCH_MESSAGES.noResults)
      return
    }
    setCandidates(result.candidates)
    setOpen(true)
    setMessage(
      result.candidates.length === 1
        ? '1 result. Use the arrow keys and Enter to select it.'
        : `${result.candidates.length} results. Use the arrow keys and Enter to choose one.`,
    )
  }

  function choose(candidate) {
    setText(candidateLabel(candidate))
    setCandidates([])
    setOpen(false)
    setActiveIndex(-1)
    setMessage(`Selected ${candidateLabel(candidate)}.`)
    onSelect(candidate)
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      if (candidates.length === 0) return
      event.preventDefault()
      setOpen(true)
      const step = event.key === 'ArrowDown' ? 1 : -1
      setActiveIndex((i) => (i < 0 ? (step === 1 ? 0 : candidates.length - 1) : (i + step + candidates.length) % candidates.length))
    } else if (event.key === 'Enter') {
      if (open && activeIndex >= 0 && candidates[activeIndex]) {
        event.preventDefault()
        choose(candidates[activeIndex])
      }
    } else if (event.key === 'Escape') {
      if (open) {
        event.preventDefault()
        setOpen(false)
        setActiveIndex(-1)
      }
    }
  }

  const expanded = open && candidates.length > 0

  return (
    <form role="search" onSubmit={handleSubmit} className="relative" noValidate>
      <label htmlFor={inputId} className="block text-sm font-semibold text-white">
        Search for a city
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id={inputId}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-activedescendant={expanded && activeIndex >= 0 ? `${listId}-opt-${activeIndex}` : undefined}
          aria-describedby={messageId}
          aria-invalid={invalid || undefined}
          autoComplete="off"
          value={text}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onBlur={() => setOpen(false)}
          placeholder="e.g. Pune"
          className="min-h-[44px] w-full rounded border-2 border-slate-400 bg-slate-950 px-3 py-1 text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        />
        <button
          type="submit"
          className="min-h-[44px] rounded border-2 border-slate-300 px-3 py-1 font-semibold text-white hover:bg-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
        >
          Search
        </button>
      </div>
      <ul
        id={listId}
        role="listbox"
        aria-label="Location results"
        hidden={!expanded}
        className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded border-2 border-slate-400 bg-slate-950 text-white"
      >
        {candidates.map((candidate, index) => (
          <li
            key={`${candidate.name}-${candidate.lat}-${candidate.lon}`}
            id={`${listId}-opt-${index}`}
            role="option"
            aria-selected={index === activeIndex}
            onMouseDown={(e) => e.preventDefault()}
            onClick={() => choose(candidate)}
            className={`cursor-pointer px-3 py-2 ${index === activeIndex ? 'bg-slate-700 underline' : 'hover:bg-slate-800'}`}
          >
            {candidateLabel(candidate)}
          </li>
        ))}
      </ul>
      <p
        id={messageId}
        role="status"
        aria-live="polite"
        data-testid="location-message"
        className={`mt-1 min-h-[1.25rem] text-sm ${invalid ? 'font-semibold text-amber-200' : 'text-slate-200'}`}
      >
        {invalid && <span aria-hidden="true">⚠ </span>}
        {message}
      </p>
    </form>
  )
}
