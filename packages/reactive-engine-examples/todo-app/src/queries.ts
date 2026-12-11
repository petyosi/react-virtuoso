import { Query } from '@virtuoso.dev/reactive-engine-query'

import { readJson } from './api'

import type { List, Task } from './types'

const API_BASE = 'http://localhost:3001'

export const listsQuery = Query<void, List[]>({
  queryFn: async (_, signal) => {
    const res = await fetch(`${API_BASE}/lists`, { signal })
    if (!res.ok) {
      throw new Error('Failed to fetch lists')
    }
    return readJson<List[]>(res)
  },
  initialParams: undefined,
})

export const tasksQuery = Query<{ listId: string }, Task[]>({
  queryFn: async ({ listId }, signal) => {
    const res = await fetch(`${API_BASE}/tasks?listId=${listId}`, { signal })
    if (!res.ok) {
      throw new Error('Failed to fetch tasks')
    }
    const tasks = await readJson<Task[]>(res)
    return tasks.filter((task) => task.listId === listId)
  },
  initialParams: { listId: '' },
})
