import { Engine } from '@virtuoso.dev/reactive-engine-core'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { hiddenToggleFailures$, hideToggleFailures$, toggleFailed, toggleTaskMutation } from './mutations'

async function flushPromises() {
  for (let index = 0; index < 10; index++) {
    // oxlint-disable-next-line no-await-in-loop
    await Promise.resolve()
  }
}

// Every request fails, so each toggle settles as a failure.
beforeEach(() => {
  vi.stubGlobal(
    'fetch',
    vi.fn(() => Promise.resolve({ ok: false }))
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('hideToggleFailures$', () => {
  it('hides a repeated toggle failure of the same task', async () => {
    const engine = new Engine()
    const failureShows = () =>
      toggleFailed(engine.getValue(toggleTaskMutation.status$).get(1), engine.getValue(hiddenToggleFailures$).get(1) ?? 0)

    engine.pub(toggleTaskMutation.mutate$, { id: 1, done: true })
    await flushPromises()
    expect(failureShows()).toBe(true)

    engine.pub(hideToggleFailures$, 1)
    expect(failureShows()).toBe(false)
    // Hiding also dismisses the record: nothing runs, and no success is waiting for the query to catch up.
    expect(engine.getValue(toggleTaskMutation.status$).has(1)).toBe(false)

    engine.pub(toggleTaskMutation.mutate$, { id: 1, done: true })
    await flushPromises()
    expect(failureShows()).toBe(true)

    engine.pub(hideToggleFailures$, 1)
    expect(failureShows()).toBe(false)
    // Hiding also dismisses the record: nothing runs, and no success is waiting for the query to catch up.
    expect(engine.getValue(toggleTaskMutation.status$).has(1)).toBe(false)
  })
})
