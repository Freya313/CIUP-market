import { childrenOf, parentOf, nameOf, catName } from './categories.js'

export const TURQUOISE = '#47D7AC'
export const INK = '#1D1D1B'
export const TEAL = '#0B6B57'

export function chipStyle(on) {
  return { minHeight: 44, padding: '0 16px', borderRadius: 999, fontWeight: 600, fontSize: 15, display: 'inline-flex', alignItems: 'center', gap: 8, border: on ? '1.5px solid ' + TEAL : '1.5px solid #BDB9AD', background: on ? TURQUOISE : '#fff', color: INK, cursor: 'pointer' }
}

const row = { display: 'flex', flexWrap: 'wrap', gap: 8 }

// A row of single-choice chips. options: [[value, label]]
export function Choices({ options, value, onPick }) {
  return (
    <div style={row}>
      {options.map(([v, label]) => (
        <button type="button" key={v} onClick={() => onPick(v)} aria-pressed={value === v} style={chipStyle(value === v)}>{label}</button>
      ))}
    </div>
  )
}

// Chips where several can be on at once. options: [[value, label, swatch]]
export function MultiChoices({ options, values, onToggle, onDone, doneLabel }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={row}>
        {options.map(([v, label, swatch]) => {
          const on = values.includes(v)
          return (
            <button type="button" key={v} onClick={() => onToggle(v)} aria-pressed={on} style={chipStyle(on)}>
              {swatch && <span aria-hidden="true" style={{ width: 16, height: 16, borderRadius: 999, background: swatch, border: '1px solid #8C887B' }} />}
              {label}
              {on && <span aria-hidden="true">✓</span>}
            </button>
          )
        })}
      </div>
      {onDone && (
        <button type="button" onClick={onDone} style={{ alignSelf: 'flex-start', minHeight: 44, padding: '0 22px', border: 'none', borderRadius: 10, background: INK, color: '#fff', fontWeight: 700, fontSize: 15 }}>{doneLabel}</button>
      )}
    </div>
  )
}

// Shows one level of the category tree at a time. With countFor (browsing) it
// also offers "All" and item counts; without it (selling) it only picks.
export function CategoryPicker({ value, onPick, countFor, t, lang }) {
  const hasChildren = childrenOf(value).length > 0
  const level = hasChildren ? value : parentOf(value)
  const options = childrenOf(level)

  const chip = (path, label, key = path) => (
    <button type="button" key={key} onClick={() => onPick(path)} aria-pressed={value === path} style={chipStyle(value === path)}>
      {label}
      {countFor && <span style={{ fontSize: 13, fontWeight: 700, padding: '1px 8px', borderRadius: 999, background: value === path ? '#fff' : '#E7E4DA' }}>{countFor(path)}</span>}
    </button>
  )

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {level && (
        <button type="button" onClick={() => onPick(parentOf(level))}
          style={{ alignSelf: 'flex-start', minHeight: 44, padding: 0, border: 'none', background: 'none', color: TEAL, fontWeight: 700, fontSize: 15 }}>
          ‹ {parentOf(level) ? catName(parentOf(level), lang) : t.allCategories}
        </button>
      )}
      <div style={row}>
        {countFor && chip(level, level ? t.allIn(catName(level, lang)) : t.all, 'all')}
        {options.map(node => chip(level ? level + '/' + node[0] : node[0], nameOf(node, lang)))}
      </div>
    </div>
  )
}
