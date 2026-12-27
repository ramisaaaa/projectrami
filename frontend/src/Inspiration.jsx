export default function Inspiration({ onPalette, activePalette, theme, busy, current, search }) {
  return (
    <section className="inspiration" aria-label="Bedroom inspiration">
      <button type="button" disabled={busy} onClick={search}>
        {busy ? 'Finding bedrooms…' : 'Find bedroom inspiration'}
      </button>
      {current?.error && <small role="alert">{current.error}</small>}
      {current?.matches && (
        <>
          <strong role="status">{current.matches.length} {theme} references</strong>
          <div className="inspiration-photos">
            {current.matches.map(({ id, image, palette }, i) => (
              <div className="reference" key={id}>
                <img src={image} alt={`${theme} bedroom reference ${i + 1}`} />
                {palette && (
                  <>
                    <div className="reference-colors">
                      {Object.entries(palette).map(([role, color]) => (
                        <span key={role} title={`${role} ${color}`} style={{ backgroundColor: color }} />
                      ))}
                    </div>
                    <button type="button" onClick={() => onPalette(palette)}
                      aria-pressed={Object.keys(palette).every(role => activePalette?.[role] === palette[role])}>
                      Use colours from photo {i + 1}
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        </>
      )}
    </section>
  )
}
