import profiles from './photoPlacement.json' with { type: 'json' }

// Score a projected furniture centre using the fitted diagonal Gaussian mixture.
// A smaller penalty means the location was more typical in training photographs.
export function placementPenalty(style, name, view) {
  const components = profiles[style]?.[name]?.components
  if (!components?.length) return 0
  const x = (view[0]+view[2])/2, y = (view[1]+view[3])/2
  let probability = 0, maximum = 0
  for (const [weight, mx, my, vx, vy] of components) {
    const scale = weight / Math.sqrt(vx*vy)
    probability += scale * Math.exp(-.5*((x-mx)**2/vx + (y-my)**2/vy))
    maximum += scale
  }
  return -.09*Math.log(Math.max(.001,probability/maximum))
}

export function themedPieces(style) {
  const profile = profiles[style]
  if (!profile) return ['Bed','Bedside table']
  const extras = Object.keys(profile).filter(name=>name!=='Bed')
    .sort((a,b)=>profile[b].count-profile[a].count)
  // A bedroom needs a bed. Keep at least one accessory, then favour common items.
  return ['Bed', ...extras.filter((name,index)=>index===0 || profile[name].count/profile[name].total >= .08)]
}

export function insideShape(x,y,points) {
  let inside = false
  for (let i=0,j=points.length-1; i<points.length; j=i++) {
    const [a,b]=points[i], [c,d]=points[j]
    if ((b>y)!==(d>y) && x < (c-a)*(y-b)/(d-b)+a) inside=!inside
  }
  return inside
}

export function fitsOutline(view, outline) {
  const [l,t,r,b]=view
  if (l<0 || t<0 || r>1 || b>1) return false
  // Require the whole projected bounding rectangle to fit the drawn region.
  for (let i=0;i<=6;i++) for (let j=0;j<=6;j++) {
    if (!insideShape(l+(r-l)*i/6,t+(b-t)*j/6,outline)) return false
  }
  return true
}
