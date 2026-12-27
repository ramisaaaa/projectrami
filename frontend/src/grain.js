import {DataTexture, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace} from 'three'

// Continuous vertical grain with several scales of undulation, shared by wood surfaces.
const size=256
const pixels=new Uint8Array(size*size*4)
for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const a=x*Math.PI*2/size,b=y*Math.PI*2/size
  const grain=a*31+.9*Math.sin(b+3*a)+.36*Math.cos(3*b+2*a)
  const tone=Math.round(235+6*Math.sin(grain)+4*Math.sin(grain*3)+6*Math.sin(a*7)+3*Math.sin(97*a+85*b))
  const i=4*(y*size+x)
  pixels.set([tone,tone-2,tone-5,255],i)
}
export const grainMap=new DataTexture(pixels,size,size)
grainMap.colorSpace=SRGBColorSpace
grainMap.wrapS=grainMap.wrapT=RepeatWrapping
grainMap.magFilter=LinearFilter
grainMap.minFilter=LinearMipmapLinearFilter
grainMap.generateMipmaps=true
grainMap.needsUpdate=true
