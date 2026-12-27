export default function AreaControls({box, onChange, disabled}) {
  const bounds = box ?? [0,0,1,1]
  return <details className="area-controls">
    <summary>Adjust rectangle</summary>
    {['Left','Top','Right','Bottom'].map((name,i) =>
      <label key={name}>{name} · {Math.round(bounds[i]*100)}%
        <input type="range" disabled={disabled}
          min={i<2 ? 0 : Math.round(bounds[i-2]*100)}
          max={i<2 ? Math.round(bounds[i+2]*100) : 100}
          value={Math.round(bounds[i]*100)}
          onChange={event=>onChange(bounds.map((v,index)=>index===i ? event.target.valueAsNumber/100 : v))} />
      </label>
    )}
  </details>
}
