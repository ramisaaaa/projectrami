export function updateReview(state, action) {
  if (action.type === 'reset') return null
  if (action.type === 'fit' && state) {
    return { ...action.result, furniture: state.furniture, confirmed: state.confirmed }
  }
  if (action.type === 'start' || action.type === 'fit') {
    return { ...action.result, furniture: action.result.furniture ?? [], confirmed: false }
  }
  const items = state.furniture
  switch (action.type) {
    case 'rename':
      return { ...state, confirmed: false, furniture: items.map((item, i) =>
        i === action.index ? { ...item, name: action.name, score: null } : item) }
    case 'remove':
      return { ...state, confirmed: false, furniture: items.filter((_, i) => i !== action.index) }
    case 'add':
      return { ...state, confirmed: false, furniture: [...items, { name: action.name }] }
    case 'confirm':
      return { ...state, confirmed: true }
    default:
      return state
  }
}

// Dimensions affect the camera fit. Changing a style or correcting a label does not.
export function canReuseFit(result, { width, depth, height }) {
  return Boolean(result?.scene && result.width === width &&
    result.depth === depth && result.height === height)
}
