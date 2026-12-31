import test from 'node:test'
import assert from 'node:assert/strict'
import { ROOMS, EXHIBITS, TOUR, buildGrid, buildPatches, packAtlas, findPath, walkable, viewOf, roomAt } from '../js/plan.js'
const grid = buildGrid()
test('đủ sảnh và 6 phòng, phòng nào cũng có trưng bày', () => {
  assert.equal(ROOMS.length, 7)
  for (const r of ROOMS.slice(1)) assert.ok(EXHIBITS.filter(e => e.room === r.id).length >= 6, r.id)
})
test('điểm đứng của mọi phòng và hiện vật đều đi tới được từ sảnh', () => {
  const start = ROOMS[0].start
  for (const r of ROOMS) assert.ok(walkable(grid, r.start[0], r.start[1]) && findPath(grid, start, r.start), r.id)
  for (const e of EXHIBITS) {
    const v = viewOf(e)
    assert.ok(walkable(grid, v.x, v.z), e.id + ' đứng vào vật cản')
    assert.equal(roomAt(v.x, v.z).id, e.room, e.id)
    assert.ok(findPath(grid, start, [v.x, v.z]), e.id)
  }
  assert.equal(new Set(TOUR).size, EXHIBITS.length)
})
test('bản đồ sáng chứa đủ mọi mặt', () => { packAtlas(buildPatches().patches) })
