import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import {readFileSync} from 'node:fs'

const demoFiles=['tour.mp4','logo.svg','bedrooms/empty.png',...['scandinavian','modern','industrial','boho','minimalist'].map(style=>'demo/'+style+'.png')]

export default defineConfig(({mode})=>{
  const demo=mode==='portfolio'
  return {
    publicDir:demo?false:'public',
    plugins:[react(),demo && {
      name:'portfolio-assets',
      buildStart(){
        for(const fileName of demoFiles){
          this.emitFile({type:'asset',fileName,source:readFileSync(new URL('./public/'+fileName,import.meta.url))})
        }
      },
    }],
    server:{proxy:{'/api':'http://127.0.0.1:8000'}},
  }
})
