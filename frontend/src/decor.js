// Local dimensions in cm. Keep geometry shared by WebGL and the CPU fallback.
export const extras = {
  Ottoman:[62,44,62], Sideboard:[140,77,44], Chair: [52,86,54], Bench: [110,46,42], Bookshelf: [86,172,32],
  'Floor lamp': [44,158,44], Plant: [52,112,52],
}
export function parts(name,{wood,accent,bedding,walls},rug,width,depth) {
  const blocks=[]
  const add=(position,size,color)=>blocks.push({position,size,color})
  if(name==='Rug'){
    const w=Math.min(width-.3,rug==='runner'?.8:2.3)
    const d=Math.min(depth-.3,rug==='runner'?2.4:1.65)
    add([0,.004,0],[w,.008,d],accent)
    add([0,.009,0],[w-.09,.002,d-.09],bedding)
    add([0,.011,0],[w-.14,.002,d-.14],rug==='woven'?wood:accent)
    for(const sign of [-1,1]) for(const inset of [.12,.16])
      add([0,.013,sign*(d/2-inset)],[w-.14,.002,.018],walls)
  } else if(name==='Chair'||name==='Bench'){
    const chair=name==='Chair', w=chair?.52:1.1,d=chair?.54:.42
    for(const x of [-1,1]) for(const z of [-1,1])
      add([x*(w/2-.05),.19,z*(d/2-.05)],[.045,.38,.045],wood)
    add([0,.37,0],[w,.05,d],wood)
    add([0,.426,0],[w,.068,d],accent)
    if(chair){
      for(const x of [-.21,.21]) add([x,.61,-.24],[.04,.48,.04],wood)
      add([0,.75,-.23],[.52,.22,.08],accent)
    }
  } else if(name==='Ottoman'){
    add([0,.22,0],[.62,.44,.62],accent)
  } else if(name==='Sideboard'){
    add([0,.47,0],[1.4,.6,.44],wood)
    for(const x of [-.58,.58]) for(const z of [-.15,.15]) add([x,.09,z],[.05,.18,.05],wood)
  } else if(name==='Bookshelf'){
    add([0,.86,-.15],[.86,1.72,.02],wood)
    for(const x of [-.415,.415]) add([x,.86,0],[.03,1.72,.32],wood)
    for(let i=0;i<6;i++){
      const y=.015+i*.338
      add([0,y,0],[.8,.03,.32],wood)
      if(i===5) break
      for(let j=0;j<6;j++){
        const h=.18+.025*((i+j)%5)
        add([(i%2?.02:-.35)+j*.056,y+.015+h/2,0],[.05,h,.2],[accent,bedding,walls,'#506975'][j%4])
      }
    }
  } else if(name==='Floor lamp'){
    add([0,.02,0],[.32,.04,.32],wood)
    add([0,.68,0],[.035,1.32,.035],wood)
    add([0,1.43,0],[.44,.3,.44],'#ffe7bb')
  } else if(name==='Plant'){
    add([0,.18,0],[.32,.36,.32],'#bc8164')
    add([0,.69,0],[.035,.66,.035],'#486742')
    for(let i=0;i<8;i++){
      const x=i%2?0:.13*(i%4-1),z=i%2?.13*(i%4-2):0
      add([x,.5+i*.08,z],[x?.26:.12,.12,z?.26:.12],i%3?'#547852':'#799560')
    }
  }
  return blocks
}
