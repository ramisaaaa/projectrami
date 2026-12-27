const accessories={
  curtains:'curtains',drapes:'curtains',art:'art',artwork:'art','wall art':'art',painting:'art',
  mirror:'mirror',cushions:'cushions',pillows:'cushions',vase:'objects',accessories:'objects',
}
export const tones={sage:'#98ad92',blush:'#dfacae',pink:'#ddacb6',blue:'#809fb7',cream:'#efe2ca',
  beige:'#cdbda7',green:'#688364',navy:'#314965',white:'#f9f6ed',ivory:'#f6efdc',
  rust:'#ae573e',terracotta:'#bd7254',mustard:'#c49b41',charcoal:'#41444b',black:'#2d3033',
  gray:'#989da1',grey:'#989da1',teal:'#367b79',lavender:'#b5a1ca',ochre:'#cb984f'}

export function preferences(text){
  const input=text.toLowerCase().replaceAll('’',"'").replace(/\bthrow (pillows|cushions)\b/g,'$1')
    .replace(/\b(?:decorative |throw )?pillows?\b/g,'pillows')
    .replace(/\b(?:wall paintings?|prints?)\b/g,'artwork').replace(/\bmirrors\b/g,'mirror')
  const accents={},colors={}
  let lighting
  const words=Object.keys(accessories).join('|')
  for(const clause of input.split(/[.;!\n]|\b(?:but|however|instead)\b/)){
    let negative=false
    for(const segment of clause.split(/,|\b(?:and|or)\b/)){
      if(/\b(?:add|include|use|bring in|with|want|give me|install|put|hang)\b/.test(segment)) negative=false
      if(/\b(?:without|no|avoid|skip|remove|exclude|don't|do not|get rid of|not)\b/.test(segment)) negative=true
      if(/\b(?:don't remove|do not remove|keep my|leave my)\b/.test(segment))continue
      const tone=segment.match(new RegExp('\\b('+Object.keys(tones).join('|')+')\\b'))?.[1]
      for(const match of segment.matchAll(new RegExp('\\b('+words+')\\b','g'))){
        const key=accessories[match[1]]
        accents[key]=!negative
        if(tone&&!negative) colors[key]=tones[tone]
      }
      const light=segment.match(/\b(warm|cool|neutral|golden|soft) (?:ambient |natural )?(?:light|lighting|lights|glow)\b/)
      if(light&&!negative) lighting=['golden','soft'].includes(light[1])?'warm':light[1]
      if(!negative && tone && /\b(?:duvet|bedding|bedspread|linen sheets)\b/.test(segment))colors.bedding=tones[tone]
    }
  }
  return {...(Object.keys(accents).length?{accents}:{}),...(Object.keys(colors).length?{colors}:{}),...(lighting?{lighting}:{})}
}
