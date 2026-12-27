import { preferences } from './preferences.js'
// A small command grammar. Only change the plan for phrases we recognise.
const aliases = {
  sideboard:'sideboard',ottoman:'ottoman',chair:'chair', bench:'bench', bookshelf:'bookshelf', plant:'plant', 'floor lamp':'floor lamp',
  bed: 'bed', desk: 'desk', 'study desk': 'desk', wardrobe: 'wardrobe',
  'side table': 'bedside table', nightstand: 'bedside table', 'bedside table': 'bedside table',
}
const command = /^(keep|remove|replace|add) (?:my |the |a |an )?(?:existing )?(ottoman|sideboard|chair|bench|plant|floor lamp|bookshelf|bedside table|side table|nightstand|study desk|desk|wardrobe|bed)(.*)$/
const pinkBlue = /^use (?:muted |soft )?(?:pinks? and blues?|blues? and pinks?)(?: colou?rs?)?$/

export function interpret(items, text, style, matched = false, starter) {
  let names = items.length ? items.map(item => item.name) : starter?.map(name=>name.toLowerCase()) ?? ['bed', 'bedside table', 'wardrobe', 'desk']
  const notes = []
  const decor = preferences(text)
  const replace = new Set()
  let paletteId
  const normalized = matched ? text.toLowerCase()
    .replace(/\bchange the position of\b/g,'move')
    .replace(/\b(?:put|place|insert)\b/g,'add')
    .replace(/\badd (?:an? )?(?:(?:small|wooden|oak|white|blue|pink|new|tall|large) )+(?=desk|bedside table|side table|bed|wardrobe)/g,'add ')
    : text
  const clauses = normalized.toLowerCase()
    .replace(/\b(?:and|with) (?=(?:an? |some |the )?(?:[a-z]+ ){0,2}(?:curtains|drapes|cushions|pillows|artwork|wall art|mirror|accessories|vase|lighting)\b)/g,', ')
    .replace(/\b(?:put|place|insert)\b/g,'add')
    .replace(/\b(?:small|wooden|oak|white|blue|pink|new|tall|large|green|soft|beige|red|black) (?=ottoman|sideboard|chair|bench|floor lamp|plant|bookshelf|rug|wallpaper)/g,'')
    .replace(/\b(?:potted plant|houseplant)\b/g,'plant')
    .replace(/\bbookcase\b/g,'bookshelf')
    .replace(/\barea rug\b/g,'rug')
    .replace(/\band (?=(?:(?:an?|the|my) )?(?:ottoman|sideboard|chair|bench|bookshelf|floor lamp|plant|rug|wallpaper|runner|woven rug|striped wallpaper|desk|bedside table|side table|nightstand|wardrobe)\b)/g,', ')
    .split(/[,.;!\n]+|\band\s+(?=keep\b|remove\b|replace\b|add\b|use\b)/)
  let listAction=''
  for (const raw of clauses) {
    let phrase = raw.trim().replace(/^and\s+/, '').replace(/\s+/g, ' ')
    if (!phrase) continue
    if (Object.keys(preferences(phrase)).length && !/\b(bed|wardrobe|chair|desk|bench|plant|bookshelf|lamp|rug|wallpaper|table|ottoman|sideboard|study|reading|work|storage)\b/.test(phrase)) continue
    if (listAction && /^(?:(?:an?|the|my) )?(?:ottoman|sideboard|chair|bench|bookshelf|floor lamp|plant|rug|wallpaper|runner|woven rug|striped wallpaper|desk|bedside table|side table|nightstand|wardrobe)\b/.test(phrase))
      phrase=listAction+' '+phrase
    listAction=phrase.match(/^(add|remove|keep)\b/)?.[1]??''
    const surface=phrase.match(/^(add|use|remove|place|put|install) (?:my |the |a |an )?(?:(woven|striped|floral|neutral|bordered|runner|arched) )?(rug|runner|wallpaper)(?: on (?:the )?(back|left) wall)?$/)
    if(surface){
      const [,verb,kind,noun,wall]=surface
      if(noun==='wallpaper'){
        decor.finish=verb==='remove'?'paint':({striped:'lines',arched:'arches',woven:'arches'}[kind]??'sprigs')
        if(wall) decor.wall=wall
      } else decor.rug=verb==='remove'?'none':noun==='runner'||kind==='runner'?'runner':kind==='bordered'?'border':'woven'
      continue
    }
    if (pinkBlue.test(phrase) && style === 'scandinavian') {
      paletteId = 'rose-sky'
      notes.push('Use Rose & Sky.')
      continue
    }
    if (matched && /^move (?:my |the )?(bed|wardrobe|desk|bedside table)$/.test(phrase)) {
      notes.push('Try a different placement for the '+phrase.split(' ').slice(-1)[0]+'.')
      continue
    }
    if (matched && /wallpaper|lighting|repaint|flooring/.test(phrase)) {
      notes.push('Sent to the image renderer · '+phrase)
      continue
    }
    const match = phrase.match(command)
    if (!match) {
      notes.push(`Not applied: “${phrase}”.`)
      continue
    }
    const [, action, noun, extra] = match
    const name = aliases[noun]
    const windowRequest = action === 'add' && /^ (near|by) the window$/.test(extra)
    if ((extra && !windowRequest) || (action === 'remove' && name === 'bed')) {
      notes.push(`Not applied: “${phrase}”.`)
      continue
    }
    if (action === 'replace' && !items.some(item => item.name === name)) {
      notes.push(`Cannot replace the ${name} because it isn't in the confirmed list.`)
      continue
    }
    if (action === 'replace') replace.add(name)
    else replace.delete(name)
    if (action === 'remove') {
      names = names.filter(item => item !== name)
      notes.push(`Exclude the ${name}.`)
    } else if (action === 'keep' && !items.some(item => item.name === name)) {
      notes.push(`Cannot keep the ${name} because it isn't in the confirmed list.`)
    } else {
      if (!names.includes(name)) names.push(name)
      notes.push(action === 'replace' ? `Suggest a replacement ${name}.` : `Include the ${name} if it fits.`)
      if (windowRequest) notes.push(matched ? 'Prefer the detected window where space permits.' : 'Window placement is not supported yet.')
    }
  }
  // An empty list triggers the generator's starter set, so explicitly request a bed.
  if (!names.includes('bed')) names.push('bed')
  const brief = { owned: items.map(item => item.name), requested: names, replace: [...replace] }
  return { decor, brief, items: names.map(name => ({ name })), paletteId, notes }
}
