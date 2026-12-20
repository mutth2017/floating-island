import 'fake-indexeddb/auto'
import { describe, it, expect } from 'vitest'
import { Game } from '../app/game'
import { createRepo } from './repo'

const now = new Date(2026, 11, 21, 20, 0)
let seq = 0

// iOS Safari can drop the IndexedDB connection while the app is in the background.
describe('a dropped database connection', () => {
  it('still saves a book, exactly once', async () => {
    const repo = await createRepo(`drop-${++seq}`)
    const game = new Game(repo)
    await game.load(now)
    repo.close()
    await game.saveBook({ title: 'เด็กดี', totalPages: 20, lastReadPage: 5 })
    const { books, balance } = await game.load(now)
    expect(books.map(b => [b.title, b.lastReadPage])).toEqual([['เด็กดี', 5]])
    expect(balance).toBe(100)
  })

  it('recovers when many reads fail together, and for multi-store writes', async () => {
    const repo = await createRepo(`drop-${++seq}`)
    const game = new Game(repo)
    await game.load(now)
    repo.close()
    expect((await game.load(now)).balance).toBe(100)
    repo.close()
    await repo.commit({ books: [{ id: 'b', player_id: 'mut', title: 'x', totalPages: 9, lastReadPage: 0 }] })
    expect(await repo.getBooks('mut')).toHaveLength(1)
    const backup = await game.exportJson()
    repo.close()
    await game.importJson(backup)
    expect((await game.load(now)).books).toHaveLength(1)
  })

  it('sets up a new player once when the connection drops first', async () => {
    const repo = await createRepo(`drop-${++seq}`)
    repo.close()
    await repo.initPlayer('mut', now)
    await repo.initPlayer('mut', now)
    expect(await repo.getBalance('mut')).toBe(100)
  })

  it('does not retry other errors', async () => {
    const repo = await createRepo(`drop-${++seq}`)
    await expect(repo.saveBook({} as never)).rejects.toMatchObject({ name: 'DataError' })
  })
})
