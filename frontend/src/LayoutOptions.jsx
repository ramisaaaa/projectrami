

const fills = { Bed: '#dfb0ac', 'Bedside table': '#96705e', Wardrobe: '#91afc0', Desk: '#adc2a8' }

export default function LayoutOptions({ plans, active, select, width, depth, palettes, lockedPalette }) {
  if (plans.length === 1) return <small>Only one distinct arrangement found with these pieces.</small>
  return (
    <section className="layout-options" aria-label="Compare generated layouts">
      <strong>Choose a design</strong>
      <div>
        {plans.map((plan, index) => (
          <button type="button" key={index} aria-pressed={active === index}
            onClick={() => select(index)}>
            {plan.title}
            <svg viewBox={`${-width / 2 - 0.1} ${-depth / 2 - 0.1} ${width + 0.2} ${depth + 0.2}`}
              role="img" aria-label={plan.included.map(name => {
                const [x, , z] = plan.positions[name]
                return `${name} ${(x + width / 2).toFixed(2)} m from left, ${(z + depth / 2).toFixed(2)} m from back`
              }).join('. ')}>
              <rect x={-width / 2} y={-depth / 2} width={width} height={depth}
                fill="#fffdf8" stroke="#365565" strokeWidth=".05" />
              {plan.door && <rect x={plan.door.left} y={plan.door.back} width={plan.door.right-plan.door.left} height={plan.door.front-plan.door.back}
                fill="#e2ebef" stroke="#365565" strokeDasharray=".1 .08" strokeWidth=".03" />}
              {Object.entries(plan.boxes).map(([name, box]) => (
                <rect key={name} x={box.left} y={box.back} width={box.right - box.left}
                  height={box.front - box.back} rx=".06" fill={fills[name]??'#857284'}>
                  <title>{name}</title>
                </rect>
              ))}
            </svg>
            <span className="proposal-colors">{Object.values(palettes.find(p=>p.id===(lockedPalette??plan.paletteId))?.colors??{}).map((color,i)=>
              <i key={i} style={{background:color}} />)}</span>
            {palettes.find(p=>p.id===(lockedPalette??plan.paletteId))?.name??'Photo palette'}
          </button>
        ))}
      </div>
    </section>
  )
}
