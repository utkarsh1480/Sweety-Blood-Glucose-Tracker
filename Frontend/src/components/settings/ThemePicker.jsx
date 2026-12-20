import { useTheme } from '@/context/ThemeContext'

function ThemePreview({ theme }) {
  return (
    <div aria-hidden="true" className="relative overflow-hidden rounded-lg border">
      <svg viewBox="0 0 160 96" className={theme === 'Dark' ? 'bg-neutral-900 text-white' : 'bg-white text-black'}>
        <g fill="currentColor">
          <rect width="42" height="96" opacity=".05" />
          <rect x="8" y="11" width="24" height="5" rx="2" />
          <rect x="5" y="25" width="32" height="10" rx="3" opacity=".12" />
          <rect x="9" y="42" width="21" height="3" rx="1.5" opacity=".25" />
          <rect x="9" y="53" width="17" height="3" rx="1.5" opacity=".25" />
          <rect x="54" y="12" width="38" height="5" rx="2" />
          <rect x="54" y="26" width="94" height="12" rx="3" opacity=".08" />
        </g>
        <path d="M54 80H148 M54 64H148 M54 48H148" stroke="currentColor" opacity=".09" />
        <path d="M54 73 Q65 72 74 62 T94 63 T116 60 T133 54 T148 48" fill="none" stroke="#3b82f6" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      {theme === 'System' && <div className="absolute inset-y-0 right-0 w-1/2 backdrop-invert backdrop-hue-rotate-180" />}
    </div>
  )
}

function ThemePicker() {
  const { theme, setTheme } = useTheme()

  return (
    <fieldset className="grid min-w-0 max-w-xl grid-cols-3 gap-3 sm:gap-5">
      <legend className="sr-only">App theme</legend>
      {['Light', 'Dark', 'System'].map((label) => (
        <label key={label} className="cursor-pointer text-sm font-medium">
          <input
            type="radio"
            name="theme"
            value={label.toLowerCase()}
            checked={theme === label.toLowerCase()}
            onChange={event => setTheme(event.target.value)}
            className="peer sr-only"
          />
          <div className="rounded-xl border p-1 hover:border-neutral-400 peer-checked:border-blue-600 peer-checked:ring-1 peer-checked:ring-blue-600 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 motion-safe:transition-shadow">
            <ThemePreview theme={label} />
          </div>
          <span className="mt-3 flex items-center gap-2 before:size-3.5 before:rounded-full before:border before:border-neutral-300 peer-checked:before:border-4 peer-checked:before:border-blue-600">
            {label}
          </span>
        </label>
      ))}
    </fieldset>
  )
}

export default ThemePicker
