// Check model output against related words in the user's request.
const cues={
  bed:/\b(bed|mattress|headboard|sleeping area)\b/,
  desk:/\b(desk|study|office|work|workstation|workspace|laptop|computer|writing)\b/,
  'bedside table':/\b(nightstand|bedside table|side table|night table)\b/,
  'floor lamp':/\b(lamp|lamps|reading|standing light|lighting)\b/,
  chair:/\b(chair|seating|seat|armchair|reading|sit)\b/,
  wardrobe:/\b(closet|wardrobe|clothing|clothes|hanging storage)\b/,
  plant:/\b(plants?|greenery|houseplants?|botanical|foliage)\b/,
  bookshelf:/\b(books?|bookcase|bookshelf|shelves|shelving|library)\b/,
  bench:/\b(bench|window seat)\b/,ottoman:/\b(footrest|ottoman|pouf)\b/,
  sideboard:/\b(sideboard|credenza|low cabinet)\b/,
  wallpaper:/\b(wallpaper|patterned wall|wall covering|accent wall)\b/,
  rug:/\b(rugs?|carpet|runner|floor covering)\b/,
}

// Supplement the local model with explicit, reversible constraints.
export function checkIntents(text, predictions) {
  const input=text.toLowerCase().replaceAll('’',"'")
  const actions=new Map()
  for(const command of predictions){
    const noun=command.slice(command.indexOf(' ')+1).replace(/ (near|by) the window$/,'')
    const key=noun.replace(/^(striped|woven) /,'').replace(/^runner$/,'rug')
    if(!cues[key]?.test(input)) continue
    if(command.startsWith('replace ')&&!/\b(replace|exchange|swap|new|upgrade|instead)\b/.test(input)) continue
    if(command.startsWith('remove ')&&!/\b(remove|without|no|avoid|skip|discard|rid|exclude|lose|out|away|don't)\b/.test(input)) continue
    actions.set(key,command)
  }
  const study=/\b(study|workspace|workstation|work from home|home office)\b/.test(input)
  const reading=/\breading (corner|nook|spot|area)\b/.test(input)
  if((study||reading)&&!/\b(books?|bookcase|bookshelf|shelves|shelving|storage)\b/.test(input))
    actions.delete('bookshelf')
  const infer=(noun,action='add '+noun)=>{
    if(!actions.has(noun)) actions.set(noun,action)
  }
  const denied=/\b(no|without|skip|avoid|don't want|do not want) (?:a |an |any )?(study|reading|workspace|home office)\b/.exec(input)
  if(denied){
    const keys=denied[2]==='reading'?['chair','floor lamp']:['desk']
    for(const name of keys) actions.set(name,'remove '+name)
  }
  if(study) infer('desk',/\b(window|daylight)\b/.test(input)?'add desk by the window':'add desk')
  if(reading){infer('chair');infer('floor lamp')}
  if(/\b(greenery|houseplants?|potted plants?)\b/.test(input)) infer('plant')
  if(/\b(book storage|storage for books|(?:room|space|somewhere) (for|to store) (my )?books)\b/.test(input)) infer('bookshelf')
  const nouns='bedside table|floor lamp|bed|desk|wardrobe|nightstand|closet|chair|bench|sideboard|ottoman|plant|greenery|bookshelf|rug|wallpaper'
  const rule=new RegExp("\\b(do not remove|don't remove|keep|without|no|skip|avoid|remove|don't want|do not want|don't add|do not add) (?:my |an? |the |any )?("+nouns+")\\b",'g')
  for(const [,verb,item] of input.matchAll(rule)){
    const noun=({nightstand:'bedside table',closet:'wardrobe',greenery:'plant'})[item]??item
    const keep=['keep',"don't remove",'do not remove'].includes(verb)
    actions.set(noun,(keep?'keep ':'remove ')+noun)
  }
  return [...actions.values()]
}
