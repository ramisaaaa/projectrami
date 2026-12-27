import {tones} from './preferences.js'
const materials = {
  Bed:'double bed with soft linen duvet and pillows',
  'Bedside table':'nightstand with drawers',
  Plant:'potted houseplant', 'Floor lamp':'standing lamp with fabric shade',
  Ottoman:'round upholstered ottoman', Sideboard:'low sideboard with drawer pulls',
}
const nouns=['bed','wardrobe','desk','bedside table']

// A protected class has an original segmentation label in reconstruct.py.
export function preservedClasses(text=''){
  const keep=new Set()
  for(const clause of text.toLowerCase().split(/[.,;!\n]|\band\b/)){
    const match=clause.trim().match(/^(keep|move|replace|remove) (?:my |the )?(?:existing )?(bedside table|nightstand|bed|desk|wardrobe)\b/)
    if(!match) continue
    const name=match[2]==='nightstand'?'bedside table':match[2]
    if(match[1]==='keep') keep.add(name)
    else keep.delete(name)
  }
  return [...keep]
}

export function protectPixels(data,all,keep){
  for(let i=0;i<data.length;i+=4){
    const name=nouns[data[i]/25-6]
    if(name && (all||keep.includes(name))) data.fill(250,i,i+3)
  }
}

export function describeLayout(names,room){
  const clauses=(room.instructions??'').toLowerCase().split(/[.,;!\n]|\band\b/)
  const description=names.map(name=>{
    const target=new RegExp('\\b'+name.toLowerCase()+'\\b')
    const clause=clauses.find(text=>target.test(text)&&!/\b(remove|exclude|without|no|avoid)\b/.test(text))
    const modifiers=clause?.match(/\b(oak|wooden|white|blue|pink|green|beige|red|black|linen|velvet|brass|walnut|cream|leather|rattan)\b/g)??[]
    return [...modifiers,name==='Rug'?room.rug+' rug':materials[name]??name].join(' ')
  })
  const ambience=(room.instructions??'').toLowerCase().match(/\b(cozy|cosy|airy|moody|sunlit|muted|pastel|earthy|romantic|warm|cool|neutral)\b/g)??[]
  const pieces={art:'framed abstract art',mirror:'round wall mirror',curtains:'pleated curtains',cushions:'accent cushions',vase:'ceramic vase',book:'books'}
  const decor=new Set((room.styling??[]).map(item=>{
    const shade=Object.keys(tones).find(key=>tones[key]===item.color)
    return pieces[item.kind] && [shade,pieces[item.kind]].filter(Boolean).join(' ')
  }))
  return [...description,...decor,room.wallpaper,room.lighting,...new Set(ambience)].filter(Boolean).join(', ')
}
