// A deliberate palette choice wins over text rules and automatic retrieval.
export function designColours(locked, requested, result) {
  if (locked) return { message: 'Kept your selected palette.' }
  if (requested) return { preset: requested, message: 'Applied the palette from your instructions.' }
  const photo = result?.matches?.[0]?.palette
  if (photo) return { photo, message: 'Applied colours from reference 1.' }
  return { message: 'No reference palette available. Kept the current colours.' }
}

export async function searchReferences(body, signal) {
  const response = await fetch('/api/inspiration', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    signal,
  })
  const data = await response.json()
  if (!response.ok || !Array.isArray(data.matches)) {
    throw new Error(data.error || 'No references available.')
  }
  return data
}
