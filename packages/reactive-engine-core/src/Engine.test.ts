import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Cell, ComputedCell, DerivedCell, e, Engine, Pipe, Stream, Trigger } from './index'
import { map } from './operators'

describe('cells/streams', () => {
  let eng: Engine
  beforeEach(() => {
    eng = new Engine()
  })

  it('registers cells so that their value is accessed', () => {
    const cell = Cell('hello')
    expect(eng.getValue(cell)).toEqual('hello')
    eng.pub(cell, 'world')
    expect(eng.getValue(cell)).toEqual('world')
  })

  it('registers streams', () => {
    const stream = Stream<string>()
    const callback = vi.fn()
    eng.sub(stream, callback)
    eng.pub(stream, 'hello')
    expect(callback).toHaveBeenCalledWith('hello', eng)
  })

  it('implicitly registers cells used with combine', () => {
    const foo$ = Cell('foo')
    const bar$ = Cell('bar')
    const fooBar$ = eng.combine(foo$, bar$)

    const callback = vi.fn()
    eng.sub(fooBar$, callback)
    eng.pub(foo$, 'foo2')
    expect(callback).toHaveBeenCalledWith(['foo2', 'bar'], eng)
  })

  it('accepts initial cell values', () => {
    const cell = Cell('foo')
    eng = new Engine({ [cell]: 'bar' })
    expect(eng.getValue(cell)).toEqual('bar')
  })

  it('supports init function for cells', () => {
    const a$ = Cell(2)
    const b$ = Cell(2)

    e.link(b$, a$)
    eng.pub(b$, 3)
    expect(eng.getValue(a$)).toEqual(3)
  })

  it('supports init function for streams', () => {
    const a$ = Cell(2)
    const b$ = Stream()

    e.link(b$, a$)
    eng.pub(b$, 3)
    expect(eng.getValue(a$)).toEqual(3)
  })

  it('supports init function for triggers', () => {
    const a$ = Cell(2)
    const b$ = Trigger()

    e.addNodeInit((r) => {
      r.pub(a$, 3)
    }, b$)

    eng.pub(b$)
    expect(eng.getValue(a$)).toEqual(3)
  })
})

describe('engine features', () => {
  let eng: Engine

  beforeEach(() => {
    eng = new Engine()
  })

  it('supports pub/sub', () => {
    const n = Stream()
    const spy = vi.fn()
    eng.sub(n, spy)
    eng.pub(n, 'foo')
    expect(spy).toHaveBeenCalledWith('foo', eng)
  })

  it('supports undefined initial value', () => {
    const n = Cell<string | undefined>(undefined)
    const q = Cell(1)
    const tc = Cell<number>(0)

    e.link(
      e.pipe(
        e.combine(n, q),
        e.filter(([data]) => data !== undefined),
        e.map(([data]) => data?.length)
      ),
      tc
    )

    const spy = vi.fn()
    e.sub(tc, spy)

    eng.pub(n, 'foo')
    expect(spy).toHaveBeenCalledWith(3, eng)
  })

  it('connects nodes', () => {
    const a = Stream<number>()
    const b = Stream<number>()
    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value * 2)
      },
      sink: b,
      sources: [a],
    })

    const spy = vi.fn()
    eng.sub(b, spy)
    eng.pub(a, 2)
    expect(spy).toHaveBeenCalledWith(4, eng)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('publishes once with diamond dependencies', () => {
    const a = Stream<number>()
    const b = Stream<number>()
    const c = Stream<number>()
    const d = Stream<number>()
    // const e = r.node<number>()

    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value * 2)
      },
      sink: b,
      sources: [a],
    })

    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value * 3)
      },
      sink: c,
      sources: [a],
    })

    eng.connect<[number, number]>({
      map: (done) => (bVal, cVal) => {
        done(bVal + cVal)
      },
      sink: d,
      sources: [b, c],
    })

    const spy = vi.fn()
    eng.sub(d, spy)
    eng.pub(a, 2)

    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith(10, eng)
  })

  it('handles multiple conditional execution paths', () => {
    const a = Stream<number>()
    const b = Stream<number>()
    const c = Stream<number>()
    const d = Stream<number>()

    eng.connect<[number]>({
      map: (done) => (value) => {
        if (value % 2 === 0) {
          done(value)
        }
      },
      sink: c,
      sources: [a],
    })

    eng.connect<[number]>({
      map: (done) => (value) => {
        if (value % 2 === 0) {
          done(value)
        }
      },
      sink: c,
      sources: [b],
    })

    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value * 2)
      },
      sink: d,
      sources: [c],
    })

    const spy = vi.fn()
    eng.sub(c, spy)
    const spy2 = vi.fn()
    eng.sub(d, spy2)

    eng.pubIn({
      [a]: 2,
      [b]: 3,
    })
    expect(spy).toHaveBeenCalledWith(2, eng)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy2).toHaveBeenCalledWith(4, eng)
    expect(spy2).toHaveBeenCalledTimes(1)

    eng.pubIn({
      [a]: 3,
      [b]: 4,
    })
    expect(spy).toHaveBeenCalledWith(4, eng)
    expect(spy).toHaveBeenCalledTimes(2)
    expect(spy2).toHaveBeenCalledWith(8, eng)
    expect(spy2).toHaveBeenCalledTimes(2)
  })

  it('handles pull dependencies', () => {
    const a = Stream<number>()
    const b = Stream<number>()
    const c = Stream<number>()
    const d = Stream<number>()
    const e2 = Stream<number>()
    const f = Stream<number>()
    const g = Stream<number>()
    const h = Stream<number>()

    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: b,
      sources: [a],
    })

    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: c,
      sources: [b],
    })

    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: d,
      sources: [c],
    })

    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: e2,
      sources: [d],
    })

    eng.connect<[number, number]>({
      map: (done) => (aVal, eVal) => {
        done(aVal + eVal + 1)
      },
      pulls: [e2],
      sink: f,
      sources: [a],
    })

    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: g,
      sources: [f],
    })

    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: h,
      sources: [g],
    })

    const spy = vi.fn()
    eng.sub(f, spy)
    eng.pub(a, 1)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith(7, eng)
  })

  it('supports conditional connections', () => {
    const a = Stream<number>()
    const b = Stream<number>()

    eng.connect<[number]>({
      map: (done) => (value) => {
        if (value % 2 === 0) {
          done(value)
        }
      },
      sink: b,
      sources: [a],
    })

    const spy = vi.fn()
    eng.sub(b, spy)
    eng.pub(a, 1)
    eng.pub(a, 2)
    eng.pub(a, 3)
    eng.pub(a, 4)

    expect(spy).toHaveBeenCalledWith(2, eng)
    expect(spy).not.toHaveBeenCalledWith(3, eng)
    expect(spy).not.toHaveBeenCalledWith(1, eng)
    expect(spy).toHaveBeenCalledWith(4, eng)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('canceled connection cancels further execution', () => {
    const a = Stream<number>()
    const b = Stream<number>()
    const c = Stream<number>()
    const d = Stream<number>()

    eng.connect<[number]>({
      map: (done) => (value) => {
        if (value % 2 === 0) {
          done(value)
        }
      },
      sink: b,
      sources: [a],
    })

    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value)
      },
      sink: c,
      sources: [b],
    })

    eng.connect({
      map: (done) => (value) => {
        done(value)
      },
      sink: d,
      sources: [c],
    })

    const spy = vi.fn()
    eng.sub(d, spy)
    eng.pub(a, 1)
    eng.pub(a, 2)
    eng.pub(a, 3)
    eng.pub(a, 4)

    expect(spy).toHaveBeenCalledWith(2, eng)
    expect(spy).not.toHaveBeenCalledWith(3, eng)
    expect(spy).not.toHaveBeenCalledWith(1, eng)
    expect(spy).toHaveBeenCalledWith(4, eng)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('supports publishing in multiple nodes with a single call', () => {
    const a = Stream<number>()
    const b = Stream<number>()
    const c = Stream<number>()

    eng.connect<[number, number]>({
      map: (done) => (aVal, bVal) => {
        done(aVal + bVal)
      },
      sink: c,
      sources: [a, b],
    })

    const spy = vi.fn()
    eng.sub(c, spy)
    eng.pubIn({ [a]: 2, [b]: 3 })

    expect(spy).toHaveBeenCalledWith(5, eng)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('preserves multiple candidate semantics for one projection', () => {
    const source$ = Stream<number>()
    const sink$ = Cell(0)
    const spy = vi.fn()

    eng.connect<[number]>({
      map: (done) => (value) => {
        done(value)
        done(value + 1)
      },
      sink: sink$,
      sources: [source$],
    })
    eng.sub(sink$, spy)

    eng.pub(source$, 1)

    expect(eng.getValue(sink$)).toBe(2)
    expect(spy).toHaveBeenCalledOnce()
    expect(spy).toHaveBeenCalledWith(2, eng)
  })

  it('preserves accepted-then-suppressed behavior across projections', () => {
    const source$ = Stream<number>()
    const sink$ = Cell(0)
    const spy = vi.fn()

    eng.connect({
      map: (done) => (value) => {
        done(value)
      },
      sink: sink$,
      sources: [source$],
    })
    eng.connect({
      map: (done) => (value) => {
        done(value)
      },
      sink: sink$,
      sources: [source$],
    })
    eng.sub(sink$, spy)

    eng.pub(source$, 1)

    expect(eng.getValue(sink$)).toBe(1)
    expect(spy).not.toHaveBeenCalled()
  })

  it('preserves comparator errors', () => {
    const error = new Error('comparator failed')
    const cell$ = Cell(0, () => {
      throw error
    })
    const spy = vi.fn()
    eng.sub(cell$, spy)

    expect(() => {
      eng.pub(cell$, 1)
    }).toThrow(error)
    expect(eng.getValue(cell$)).toBe(0)
    expect(spy).not.toHaveBeenCalled()
  })

  it('pulls from stateful nodes', () => {
    const a = Cell('foo')
    const b = Stream()
    const c = Stream()

    eng.connect<[number, number]>({
      map: (done) => (bVal, aVal) => {
        done(aVal + bVal)
      },
      pulls: [a],
      sink: c,
      sources: [b],
    })

    const spy = vi.fn()
    eng.sub(c, spy)
    eng.pub(b, 'bar')
    expect(spy).toHaveBeenCalledWith('foobar', eng)
  })

  it('does not recall subscriptions for distinct stateful nodes', () => {
    const a = Cell('foo')
    const spy = vi.fn()
    eng.sub(a, spy)
    eng.pub(a, 'foo')

    expect(spy).toHaveBeenCalledTimes(0)
  })

  it('does not recall subscriptions for distinct stateful child nodes', () => {
    const a = Cell('bar')
    const b = Cell('foo')
    const spy = vi.fn()
    eng.connect({
      map: (value) => value,
      sink: b,
      sources: [a],
    })
    eng.sub(b, spy)
    eng.pub(a, 'foo')
    eng.pub(a, 'foo')

    expect(spy).toHaveBeenCalledTimes(0)
  })

  it('supports custom comparator when distinct flag is set', () => {
    const a = Cell({ id: 'foo' }, (current, next) => (current === undefined ? false : current.id === next.id))
    const spy = vi.fn()
    eng.sub(a, spy)
    eng.pub(a, { id: 'foo' })

    expect(spy).toHaveBeenCalledTimes(0)
  })

  it('supports subscribing to multiple nodes', () => {
    const a = Cell('bar')
    const b = Cell('foo')
    const spy = vi.fn()
    eng.connect({
      map: (value) => value,
      sink: b,
      sources: [a],
    })

    eng.subMultiple([a, b], spy)

    eng.pubIn({
      [a]: 'qux',
      [b]: 'mu',
    })

    expect(spy).toHaveBeenCalledWith(['qux', 'mu'], eng)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('pubs subscription for multiple keys when one is updated', () => {
    const a = Cell('1')
    const b = Cell('2')
    const spy = vi.fn()
    eng.subMultiple([a, b], spy)
    eng.pub(a, '2')
    expect(spy).toHaveBeenCalledWith(['2', '2'], eng)
    expect(spy).toHaveBeenCalledTimes(1)
  })
})

describe('instance subscriptions', () => {
  let eng: Engine

  beforeEach(() => {
    eng = new Engine()
  })

  it('calls the subscription', () => {
    const a = Stream<number>()
    const spy1 = vi.fn()
    e.singletonSub(a, spy1)

    eng.pub(a, 2)
    expect(spy1).toHaveBeenCalledWith(2, eng)
  })

  it('replaces the subscription', () => {
    const engine = new Engine()
    const a = Stream<number>()
    const spy1 = vi.fn()
    const spy2 = vi.fn()
    engine.singletonSub(a, spy1)
    engine.pub(a, 2)
    engine.singletonSub(a, spy2)
    engine.pub(a, 3)
    expect(spy1).toHaveBeenCalledTimes(1)
    expect(spy2).toHaveBeenCalledTimes(1)
  })

  it('returns an unsubscribe handler', () => {
    const engine = new Engine()
    const a = Stream<number>()
    const spy1 = vi.fn()
    const unsub = engine.singletonSub(a, spy1)
    engine.pub(a, 2)
    unsub()
    engine.pub(a, 3)
    expect(spy1).toHaveBeenCalledTimes(1)
  })

  it('removes delegated subscriptions when a child is disposed', () => {
    const node$ = Stream<number>(false)
    const parent = new Engine()
    const child = new Engine({}, undefined, parent)
    const subscriber = vi.fn()
    parent.register(node$)
    child.sub(node$, subscriber)

    child.dispose()
    parent.pub(node$, 1)

    expect(subscriber).not.toHaveBeenCalled()
  })

  it('keeps delegated singleton subscriptions scoped to each child', () => {
    const node$ = Stream<number>(false)
    const parent = new Engine()
    const firstChild = new Engine({}, undefined, parent)
    const secondChild = new Engine({}, undefined, parent)
    const firstSubscriber = vi.fn()
    const secondSubscriber = vi.fn()
    parent.register(node$)
    firstChild.singletonSub(node$, firstSubscriber)
    secondChild.singletonSub(node$, secondSubscriber)

    firstChild.dispose()
    parent.pub(node$, 1)

    expect(firstSubscriber).not.toHaveBeenCalled()
    expect(secondSubscriber).toHaveBeenCalledTimes(1)
  })

  it('replaces and removes a delegated singleton subscription', () => {
    const node$ = Stream<number>(false)
    const parent = new Engine()
    const child = new Engine({}, undefined, parent)
    const firstSubscriber = vi.fn()
    const secondSubscriber = vi.fn()
    parent.register(node$)

    const firstUnsubscribe = child.singletonSub(node$, firstSubscriber)
    child.singletonSub(node$, secondSubscriber)
    firstUnsubscribe()
    parent.pub(node$, 1)

    expect(firstSubscriber).not.toHaveBeenCalled()
    expect(secondSubscriber).toHaveBeenCalledTimes(1)

    child.singletonSub(node$, undefined)
    parent.pub(node$, 2)
    expect(secondSubscriber).toHaveBeenCalledTimes(1)
  })

  it('resets delegated singleton subscriptions', () => {
    const node$ = Stream<number>(false)
    const parent = new Engine()
    const child = new Engine({}, undefined, parent)
    const subscriber = vi.fn()
    parent.register(node$)
    child.singletonSub(node$, subscriber)

    child.resetSingletonSubs()
    parent.pub(node$, 1)

    expect(subscriber).not.toHaveBeenCalled()
  })

  it('supports changing a cell value', () => {
    const a = Cell(1)
    const b = Stream<number>(false)

    e.changeWith(a, b, (aVal, bVal) => aVal + bVal)

    eng.pub(b, 2)
    expect(eng.getValue(a)).toEqual(3)
    eng.pub(b, 2)
    expect(eng.getValue(a)).toEqual(5)
  })

  it('supports Pipe nodes', () => {
    const a$ = Cell('foo')
    const [i$, o$] = Pipe(
      e.map<number, string>((x) => (x + 1).toString()),
      e.map((x) => `foo${x}`)
    )

    e.link(o$, a$)

    const engine = new Engine()
    engine.pub(i$, 2)
    expect(engine.getValue(a$)).toEqual('foo3')
  })
})

describe('Derived cell', () => {
  let eng: Engine

  beforeEach(() => {
    eng = new Engine()
  })

  it('creates a derived cell', () => {
    const foo$ = Cell('foo')
    const bar$ = DerivedCell(
      'foo-bar',
      e.pipe(
        foo$,
        map((val) => `${val}-bar`)
      )
    )

    eng.register(bar$)
    eng.pub(foo$, 'baz')
    expect(eng.getValue(bar$)).toEqual('baz-bar')
  })
})

describe('global connectors', () => {
  let eng: Engine
  beforeEach(() => {
    eng = new Engine()
  })

  it('supports global link', () => {
    const foo$ = Cell('foo')
    const bar$ = Stream<string>()
    e.link(foo$, bar$)
    const spy = vi.fn()
    eng.sub(bar$, spy)
    eng.pub(foo$, 'baz')
    expect(spy).toHaveBeenCalledWith('baz', eng)
  })

  it('supports global sub', () => {
    const foo$ = Cell('foo')
    const spy = vi.fn()
    e.sub(foo$, spy)

    eng.pub(foo$, 'baz')
    expect(spy).toHaveBeenCalledWith('baz', eng)
  })

  it('supports global sub after node registration', () => {
    const foo$ = Cell('foo')
    const spy = vi.fn()
    eng.register(foo$)
    e.sub(foo$, spy)

    eng.pub(foo$, 'baz')
    expect(spy).toHaveBeenCalledWith('baz', eng)
  })

  it('supports global singletonSub', () => {
    const foo$ = Cell('foo')
    const spy = vi.fn()
    const spy2 = vi.fn()
    e.singletonSub(foo$, spy)
    e.singletonSub(foo$, spy2)

    eng.pub(foo$, 'baz')
    expect(spy).not.toHaveBeenCalledWith('baz', eng)
    expect(spy2).toHaveBeenCalledWith('baz', eng)
  })

  it('supports global subMultiple', () => {
    const a = Cell('bar')
    const b = Cell('foo')
    const spy = vi.fn()

    e.subMultiple([a, b], spy)

    eng.pubIn({
      [a]: 'qux',
      [b]: 'mu',
    })

    expect(spy).toHaveBeenCalledWith(['qux', 'mu'], eng)
  })

  it('supports global changeWith', () => {
    const foo$ = Cell('foo')
    const bar$ = Stream<string>()
    e.changeWith(foo$, bar$, (foo, bar) => `${foo}-${bar}`)
    const spy = vi.fn()
    e.sub(foo$, spy)

    eng.pub(bar$, 'baz')
    expect(spy).toHaveBeenCalledWith('foo-baz', eng)
  })

  it('supports global combine', () => {
    const foo$ = Cell('foo')
    const bar$ = Cell('bar')
    const fooBar$ = e.combine(foo$, bar$)
    const callback = vi.fn()
    e.sub(fooBar$, callback)

    eng.pub(foo$, 'foo2')
    expect(callback).toHaveBeenCalledWith(['foo2', 'bar'], eng)
  })

  it('supports global combine', () => {
    const foo$ = Stream<number>()
    const fooPlusOne$ = e.pipe(
      foo$,
      map((v) => v + 1)
    )
    const bar$ = Stream<number>()

    e.link(
      e.pipe(
        foo$,
        map((v) => v + 1)
      ),
      bar$
    )

    const callback = vi.fn()
    const callback2 = vi.fn()
    e.sub(fooPlusOne$, callback)
    e.sub(bar$, callback2)

    eng.pub(foo$, 1)
    expect(callback).toHaveBeenCalledWith(2, eng)
    expect(callback2).toHaveBeenCalledWith(2, eng)
  })
})

describe('multi-node addNodeInit', () => {
  let eng: Engine

  beforeEach(() => {
    eng = new Engine()
  })

  it('supports single node (backward compatibility)', () => {
    const a$ = Cell(0)
    const result$ = Cell(0)
    const initFn = vi.fn((engine: Engine) => {
      engine.pub(result$, 42)
    })

    e.addNodeInit(initFn, a$)

    eng.pub(a$, 1)
    expect(initFn).toHaveBeenCalledTimes(1)
    expect(eng.getValue(result$)).toEqual(42)
  })

  it('runs init when first node is initialized', () => {
    const a$ = Cell(0)
    const b$ = Cell(0)
    const c$ = Cell(0)
    const result$ = Cell(0)
    const initFn = vi.fn((r: Engine) => {
      r.pub(result$, 100)
    })

    e.addNodeInit(initFn, a$, b$, c$)

    // Initialize first node
    eng.pub(a$, 1)
    expect(initFn).toHaveBeenCalledTimes(1)
    expect(eng.getValue(result$)).toEqual(100)
  })

  it('runs init when second node is initialized', () => {
    const a$ = Cell(0)
    const b$ = Cell(0)
    const c$ = Cell(0)
    const result$ = Cell(0)
    const initFn = vi.fn((r: Engine) => {
      r.pub(result$, 200)
    })

    e.addNodeInit(initFn, a$, b$, c$)

    // Initialize second node
    eng.pub(b$, 1)
    expect(initFn).toHaveBeenCalledTimes(1)
    expect(eng.getValue(result$)).toEqual(200)
  })

  it('runs init when third node is initialized', () => {
    const a$ = Cell(0)
    const b$ = Cell(0)
    const c$ = Cell(0)
    const result$ = Cell(0)
    const initFn = vi.fn((r: Engine) => {
      r.pub(result$, 300)
    })

    e.addNodeInit(initFn, a$, b$, c$)

    // Initialize third node
    eng.pub(c$, 1)
    expect(initFn).toHaveBeenCalledTimes(1)
    expect(eng.getValue(result$)).toEqual(300)
  })

  it('deduplicates init execution when multiple nodes are initialized', () => {
    const a$ = Cell(0)
    const b$ = Cell(0)
    const c$ = Cell(0)
    const result$ = Cell(0)
    const initFn = vi.fn((r: Engine) => {
      r.pub(result$, r.getValue(result$) + 1)
    })

    e.addNodeInit(initFn, a$, b$, c$)

    // Initialize all three nodes
    eng.pub(a$, 1)
    eng.pub(b$, 2)
    eng.pub(c$, 3)

    // Init should only run once
    expect(initFn).toHaveBeenCalledTimes(1)
    expect(eng.getValue(result$)).toEqual(1)
  })

  it('deduplicates init when registered after some nodes are already initialized', () => {
    const a$ = Cell(0)
    const b$ = Cell(0)
    const c$ = Cell(0)
    const result$ = Cell(0)

    // Initialize first node before adding init
    eng.pub(a$, 1)

    const initFn = vi.fn((r: Engine) => {
      r.pub(result$, 99)
    })

    // Add init - should run immediately since a$ is already initialized
    e.addNodeInit(initFn, a$, b$, c$)
    expect(initFn).toHaveBeenCalledTimes(1)
    expect(eng.getValue(result$)).toEqual(99)

    // Initialize remaining nodes - should not run again
    eng.pub(b$, 2)
    eng.pub(c$, 3)
    expect(initFn).toHaveBeenCalledTimes(1)
  })

  it('supports multiple different inits on overlapping node sets', () => {
    const a$ = Cell(0)
    const b$ = Cell(0)
    const result1$ = Cell(0)
    const result2$ = Cell(0)

    const init1 = vi.fn((engine: Engine) => {
      engine.pub(result1$, 10)
    })

    const init2 = vi.fn((engine: Engine) => {
      engine.pub(result2$, 20)
    })

    e.addNodeInit(init1, a$, b$)
    e.addNodeInit(init2, a$)

    // Initializing a$ should trigger both inits
    eng.pub(a$, 1)
    expect(init1).toHaveBeenCalledTimes(1)
    expect(init2).toHaveBeenCalledTimes(1)
    expect(eng.getValue(result1$)).toEqual(10)
    expect(eng.getValue(result2$)).toEqual(20)
  })

  it('deduplicates correctly with multiple inits and multiple initializations', () => {
    const a$ = Cell(0)
    const b$ = Cell(0)
    const counter$ = Cell(0)

    const init1 = vi.fn((engine: Engine) => {
      engine.pub(counter$, engine.getValue(counter$) + 1)
    })

    const init2 = vi.fn((engine: Engine) => {
      engine.pub(counter$, engine.getValue(counter$) + 10)
    })

    e.addNodeInit(init1, a$, b$)
    e.addNodeInit(init2, a$, b$)

    // Initialize a$
    eng.pub(a$, 1)
    // Both inits should run once
    expect(init1).toHaveBeenCalledTimes(1)
    expect(init2).toHaveBeenCalledTimes(1)
    expect(eng.getValue(counter$)).toEqual(11)

    // Initialize b$
    eng.pub(b$, 2)
    // Neither init should run again
    expect(init1).toHaveBeenCalledTimes(1)
    expect(init2).toHaveBeenCalledTimes(1)
    expect(eng.getValue(counter$)).toEqual(11)
  })

  it('deduplicates in new engine instance', () => {
    const a$ = Cell(0)
    const b$ = Cell(0)
    const result$ = Cell(0)
    const initFn = vi.fn((engine: Engine) => {
      engine.pub(result$, engine.getValue(result$) + 1)
    })

    e.addNodeInit(initFn, a$, b$)

    // First engine
    const eng1 = new Engine()
    eng1.pub(a$, 1)
    eng1.pub(b$, 2)
    expect(initFn).toHaveBeenCalledTimes(1)
    expect(eng1.getValue(result$)).toEqual(1)

    // Second engine - should track deduplication independently
    const eng2 = new Engine()
    eng2.pub(a$, 3)
    eng2.pub(b$, 4)
    expect(initFn).toHaveBeenCalledTimes(2) // Once per engine
    expect(eng2.getValue(result$)).toEqual(1)
  })
})

describe('child engine', () => {
  it('reads values from its parent engine', () => {
    const foo$ = Cell('foo')
    const parentEngine = new Engine()
    parentEngine.register(foo$)
    parentEngine.pub(foo$, 'bar')

    const childEngine = new Engine({}, undefined, parentEngine)
    expect(childEngine.getValue(foo$)).toEqual('bar')
  })

  it('subscribes to the parent engine updates', () => {
    const foo$ = Stream<number>()
    const parent = new Engine()
    parent.register(foo$)

    const bar$ = Stream<number>()
    e.link(
      e.pipe(
        foo$,
        map((val) => val + 1)
      ),
      bar$
    )

    // Register bar$ in parent by using it, so child can subscribe to it
    parent.register(bar$)

    const child = new Engine({}, undefined, parent)
    const spy = vi.fn()
    child.sub(bar$, spy)
    parent.pub(foo$, 1)
    expect(spy).toHaveBeenCalledWith(2, parent)
  })

  it('publishes into parent engine cells if present', () => {
    const foo$ = Stream<number>()
    const parent = new Engine()
    parent.register(foo$)

    const bar$ = Stream<number>()
    e.link(
      e.pipe(
        foo$,
        map((val) => val + 1)
      ),
      bar$
    )

    // Register bar$ in parent by using it, so child can subscribe to it
    parent.register(bar$)

    const child = new Engine({}, undefined, parent)
    const spy = vi.fn()
    parent.sub(bar$, spy)
    child.pub(foo$, 1)
    expect(spy).toHaveBeenCalledWith(2, parent)
  })

  it('disposes the engine', () => {
    {
      const foo$ = Stream<number>()
      using engine = new Engine()
      engine.sub(foo$, () => {
        void 0
      })
    }
  })
})

describe('nested publication', () => {
  it('recomputes outer-cycle projections from the value a nested cycle published', () => {
    const a$ = Cell(0)
    const b$ = Cell('old')
    const trigger$ = Stream<number>()
    e.sub(trigger$, () => {
      e.pub(b$, 'new')
    })
    e.link(trigger$, a$)
    const computed$ = ComputedCell([a$, b$], ([a, b]) => `${a}:${b}`)
    const latest$ = e.pipe(
      a$,
      e.withLatestFrom(b$),
      map(([a, b]) => `${a}:${b}`)
    )

    const engine = new Engine()
    const combined$ = engine.combineCells([a$, b$])
    const latestSpy = vi.fn()
    engine.sub(latest$, latestSpy)
    engine.pub(trigger$, 1)

    expect(engine.getValue(b$)).toEqual('new')
    expect(engine.getValue(combined$)).toEqual([1, 'new'])
    expect(engine.getValue(computed$)).toEqual('1:new')
    expect(latestSpy).toHaveBeenCalledExactlyOnceWith('1:new', engine)
  })

  it('recomputes a projection whose other source is a root of the same publication', () => {
    const a$ = Cell(0)
    const b$ = Cell('old')
    const trigger$ = Stream<number>()
    e.sub(trigger$, () => {
      e.pub(b$, 'new')
    })

    const engine = new Engine()
    const combined$ = engine.combineCells([a$, b$])
    engine.pubIn({ [trigger$]: 1, [a$]: 1 })

    expect(engine.getValue(combined$)).toEqual([1, 'new'])
  })

  it('keeps the outer-cycle value when the outer cycle writes the cell after the nested cycle', () => {
    const a$ = Cell(0)
    const b$ = Cell('old')
    const trigger$ = Stream<number>()
    e.sub(trigger$, () => {
      e.pub(b$, 'nested')
    })
    e.link(
      e.pipe(
        trigger$,
        map(() => 'outer')
      ),
      b$
    )

    const engine = new Engine()
    const combined$ = engine.combineCells([a$, b$])
    engine.pub(trigger$, 1)

    expect(engine.getValue(b$)).toEqual('outer')
    expect(engine.getValue(combined$)).toEqual([0, 'outer'])
  })

  it('forwards the nested value to child engines when the outer cycle emitted the cell first', () => {
    const b$ = Cell('old')
    const trigger$ = Stream<number>()
    e.sub(trigger$, () => {
      e.pub(b$, 'new')
    })
    const parent = new Engine()
    parent.register(b$)
    parent.register(trigger$)

    const childValue$ = Cell('none')
    const child = new Engine({}, undefined, parent)
    child.connect({
      map: (done) => (value: string) => {
        done(value)
      },
      sink: childValue$,
      sources: [b$],
    })

    parent.pubIn({ [b$]: 'outer', [trigger$]: 1 })

    expect(parent.getValue(b$)).toEqual('new')
    expect(child.getValue(childValue$)).toEqual('new')
  })

  describe('of a stream that the outer cycle emitted', () => {
    const add$ = Stream<number>()

    it('processes each published value once', () => {
      const total$ = Cell(0)
      e.changeWith(total$, add$, (total, amount) => total + amount)
      const engine = new Engine()
      engine.register(total$)
      engine.sub(add$, (amount) => {
        if (amount === 1) {
          engine.pub(add$, 2)
        }
      })

      engine.pub(add$, 1)

      expect(engine.getValue(total$)).toEqual(3)
    })

    it('processes each value once when the subscriber reads a stream derived from the published one', () => {
      const total$ = Cell(0)
      const doubled$ = e.pipe(
        add$,
        map((amount) => amount * 2)
      )
      e.changeWith(total$, doubled$, (total, amount) => total + amount)
      const engine = new Engine()
      engine.register(total$)
      engine.sub(doubled$, (amount) => {
        if (amount === 2) {
          engine.pub(add$, 2)
        }
      })

      engine.pub(add$, 1)

      expect(engine.getValue(total$)).toEqual(6)
    })

    it('refreshes a stream whose command was replaced by a cell value in the same cycle', () => {
      const cell$ = Cell(0)
      const merged$ = Stream<number>()
      const result$ = Cell(0)
      e.link(add$, merged$)
      e.link(cell$, merged$)
      e.link(merged$, result$)
      const engine = new Engine()
      engine.register(result$)
      engine.sub(merged$, (value) => {
        if (value === 1) {
          engine.pub(cell$, 2)
        }
      })

      engine.pubIn({ [add$]: 10, [cell$]: 1 })

      expect(engine.getValue(cell$)).toEqual(2)
      expect(engine.getValue(result$)).toEqual(2)
    })

    it('does not repeat a nested value in an outer emission that came from a cell', () => {
      const total$ = Cell(0)
      const offset$ = Cell(0)
      const input$ = Stream<number>()
      e.link(offset$, input$)
      e.link(add$, input$)
      e.changeWith(total$, input$, (total, amount) => total + amount)
      const engine = new Engine()
      engine.register(total$)
      engine.sub(input$, (amount) => {
        if (amount === 1) {
          engine.pub(add$, 10)
        }
      })

      engine.pub(offset$, 1)

      expect(engine.getValue(total$)).toEqual(11)
    })

    it('forwards each value once to child engines', () => {
      const parent = new Engine()
      parent.register(add$)
      parent.sub(add$, (amount) => {
        if (amount === 1) {
          parent.pub(add$, 2)
        }
      })
      const total$ = Cell(0)
      const child = new Engine({}, undefined, parent)
      child.changeWith(total$, add$, (total, amount) => total + amount)

      parent.pub(add$, 1)

      expect(child.getValue(total$)).toEqual(3)
    })

    it('does not emit again when the outer cycle computes the value that the nested cycle emitted', () => {
      const trigger$ = Stream<number>()
      const command$ = Stream<string>()
      e.link(
        e.pipe(
          trigger$,
          map(() => 'scroll')
        ),
        command$
      )
      const engine = new Engine()
      const spy = vi.fn()
      engine.sub(command$, spy)
      engine.sub(trigger$, () => {
        engine.pub(command$, 'scroll')
      })

      engine.pub(trigger$, 1)

      expect(spy).toHaveBeenCalledTimes(1)
    })
  })

  it('refreshes a parent cell in the running cycle of a child engine', () => {
    const value$ = Cell('initial')
    const parent = new Engine()
    parent.register(value$)
    const child = new Engine({}, undefined, parent)
    const length$ = Cell(0)
    const summary$ = Cell('')
    child.connect({
      map: (done) => (value: string) => {
        done(value.length)
      },
      sink: length$,
      sources: [value$],
    })
    child.connect({
      map: (done) => (length: number, value: string) => {
        done(`${length}:${value}`)
      },
      pulls: [value$],
      sink: summary$,
      sources: [length$],
    })
    child.sub(length$, (length) => {
      if (length > 3) {
        child.pub(value$, 'new')
      }
    })

    parent.pub(value$, 'outer')

    expect(child.getValue(summary$)).toEqual('3:new')
  })
})
