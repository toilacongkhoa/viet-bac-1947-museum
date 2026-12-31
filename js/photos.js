// Ảnh treo tường của mỗi vị trí là ảnh đầu tiên coi vị trí đó là chỗ phù hợp nhất
export function wallPhotos(list) {
  const out = {}, used = new Set()
  for (const pass of [0, 1, 2]) for (const p of list) { const id = p.exhibits[pass]; if (id && !out[id] && !used.has(p.id)) { out[id] = p; used.add(p.id) } }
  return out
}
export const photosOf = (list, id) => list.filter(p => p.exhibits.includes(id)).sort((a, b) => a.exhibits.indexOf(id) - b.exhibits.indexOf(id))
