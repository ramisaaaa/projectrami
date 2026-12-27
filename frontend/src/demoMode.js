export function demoStyle(hash,styles){
  const selected=hash.split('/')[1]
  return styles.includes(selected)?selected:'scandinavian'
}

export async function studioAvailable(signal){
  try{
    const response=await fetch('/api/photo-edit',{cache:'no-store',signal})
    if(!response.ok) return false
    return typeof (await response.json()).available==='boolean'
  }catch{
    return false
  }
}
