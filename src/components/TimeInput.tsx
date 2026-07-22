import { useRef, useState } from 'react'
import {
  displayTimeBuffer, parseTimeBuffer, splitMinutes, timeBufferCapacity, toMinutes,
} from '../time'

interface Props {
  /** minutes from midnight */
  value: number
  onChange: (min: number) => void
  autoFocus?: boolean
  /** borderless variant for embedding inside a combined pill */
  bare?: boolean
}

/**
 * Masked time input (fix #1): digits only. "0520" live-formats to 5:20;
 * the colon and AM/PM are handled automatically and never typed.
 */
export default function TimeInput({ value, onChange, autoFocus, bare }: Props) {
  const [buf, setBuf] = useState<string | null>(null) // null = showing committed value
  const inputRef = useRef<HTMLInputElement>(null)
  const { h12, m, period } = splitMinutes(value)

  const commit = (nextBuf: string, nextPeriod: 'AM' | 'PM') => {
    const parsed = parseTimeBuffer(nextBuf)
    if (parsed) onChange(toMinutes(parsed.h12, parsed.m, nextPeriod))
  }

  // All edits funnel through onChange: strip everything but digits and treat
  // that as the mask buffer, so typing, deleting, and pasting all behave.
  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const digits = e.target.value.replace(/\D/g, '')
    const next = digits.slice(0, timeBufferCapacity(digits))
    setBuf(next)
    if (next) commit(next, period)
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === 'Escape') {
      setBuf(null)
      inputRef.current?.blur()
    } else if (e.key === 'Tab') {
      setBuf(null)
    }
  }

  const shown = buf !== null
    ? displayTimeBuffer(buf)
    : `${h12}:${String(m).padStart(2, '0')}`

  return (
    <div className={bare
      ? 'flex items-center gap-0.5 rounded-md px-1 py-1 focus-within:bg-base'
      : 'flex items-center gap-0.5 rounded-lg border border-line bg-base px-1.5 py-1.5 focus-within:border-accent'}>
      <input
        ref={inputRef}
        value={shown}
        placeholder="--:--"
        autoFocus={autoFocus}
        onFocus={() => setBuf('')}
        onBlur={() => setBuf(null)}
        onKeyDown={handleKeyDown}
        onChange={handleChange}
        inputMode="numeric"
        className="w-11 bg-transparent text-center text-sm font-medium tabular-nums outline-none placeholder:text-zinc-600"
        aria-label="Time"
      />
      <button
        type="button"
        onClick={() => onChange((value + 720) % 1440)}
        className="rounded px-1 py-0.5 text-[11px] font-semibold text-zinc-400 hover:bg-raised hover:text-white"
        title="Toggle AM/PM"
      >
        {period}
      </button>
    </div>
  )
}
