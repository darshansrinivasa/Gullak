import { AVATAR_COLORS } from '../../data/preferences/defaults.js'

export default function AvatarColorPicker({ value, onChange }) {
  return (
    <div
      className="flex flex-wrap gap-3"
      role="radiogroup"
      aria-label="Color theme"
    >
      {AVATAR_COLORS.map(({ id, label, swatch, onSwatch }) => {
        const selected = value === id
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={label}
            title={label}
            onClick={() => onChange(id)}
            className={`flex h-10 w-10 items-center justify-center rounded-full text-sm font-semibold ring-2 ring-offset-2 ring-offset-background transition-all ${
              selected
                ? 'scale-110 ring-primary'
                : 'ring-transparent hover:scale-105'
            }`}
            style={{ backgroundColor: swatch, color: onSwatch }}
          >
            A
          </button>
        )
      })}
    </div>
  )
}
