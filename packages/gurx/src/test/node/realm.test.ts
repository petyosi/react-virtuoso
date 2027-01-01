import { beforeEach, describe, expect, expectTypeOf, it, vi } from 'vitest'

import { Action, Cell, DerivedCell, pipe, Realm, Signal } from '../..'
import { filter, handlePromise, map, withLatestFrom } from '../../operators'

describe('gurx cells/signals', () => {
  let r: Realm
  beforeEach(() => {
    r = new Realm()
  })

  it('registers cells so that their value is accessed', () => {
    const cell = Cell('hello')
    expect(r.getValue(cell)).toEqual('hello')
    r.pub(cell, 'world')
    expect(r.getValue(cell)).toEqual('world')
  })

  it('registers signals', () => {
    const signal = Signal<string>()
    const callback = vi.fn()
    r.sub(signal, callback)
    r.pub(signal, 'hello')
    expect(callback).toHaveBeenCalledWith('hello')
  })

  it('implicitly registers cells used with combine', () => {
    const foo = Cell('foo')
    const bar = Cell('bar')
    const fooBar = r.combine(foo, bar)

    const callback = vi.fn()
    r.sub(fooBar, callback)
    r.pub(foo, 'foo2')
    expect(callback).toHaveBeenCalledWith(['foo2', 'bar'])
  })

  it('accepts initial cell values', () => {
    const cell = Cell('foo')
    r = new Realm({ [cell]: 'bar' })
    expect(r.getValue(cell)).toEqual('bar')
  })

  it('supports init function for cells', () => {
    const a = Cell(2)
    const b = Cell(2, (realm) => {
      realm.link(b, a)
    })
    r.pub(b, 3)
    expect(r.getValue(a)).toEqual(3)
  })

  it('supports init function for signals', () => {
    const a = Cell(2)
    const b = Signal((realm) => {
      realm.link(b, a)
    })
    r.pub(b, 3)
    expect(r.getValue(a)).toEqual(3)
  })

  it('supports init function for actions', () => {
    const a = Cell(2)
    const b = Action((realm) => {
      realm.pub(a, 3)
    })
    r.pub(b)
    expect(r.getValue(a)).toEqual(3)
  })

  it('gets multiple values', () => {
    const a = Cell(2)
    const b = Cell('foo')
    const result = r.getValues([a, b])
    expectTypeOf(result).toExtend<[number, string]>()
    expect(result).toEqual([2, 'foo'])
  })
})

describe('realm features', () => {
  let r: Realm

  beforeEach(() => {
    r = new Realm()
  })

  it('supports pub/sub', () => {
    const n = Signal()
    const spy = vi.fn()
    r.sub(n, spy)
    r.pub(n, 'foo')
    expect(spy).toHaveBeenCalledWith('foo')
  })

  it('supports undefined initial value', () => {
    const n = Cell<string | undefined>(undefined)
    const q = Cell(1)
    const tc = Cell<number>(0)
    r.link(
      r.pipe(
        r.combine(n, q),
        filter(([data]) => data !== undefined),
        map(([data]) => data?.length)
      ),
      tc
    )

    const spy = vi.fn()
    r.sub(tc, spy)
    r.pub(n, 'foo')
    expect(spy).toHaveBeenCalledWith(3)
  })

  it('connects nodes', () => {
    const a = Signal<number>()
    const b = Signal<number>()
    r.connect<[number]>({
      map: (done) => (value) => {
        done(value * 2)
      },
      sink: b,
      sources: [a],
    })

    const spy = vi.fn()
    r.sub(b, spy)
    r.pub(a, 2)
    expect(spy).toHaveBeenCalledWith(4)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('publishes once with diamond dependencies', () => {
    const a = Signal<number>()
    const b = Signal<number>()
    const c = Signal<number>()
    const d = Signal<number>()
    // const e = r.node<number>()

    r.connect<[number]>({
      map: (done) => (value) => {
        done(value * 2)
      },
      sink: b,
      sources: [a],
    })

    r.connect<[number]>({
      map: (done) => (value) => {
        done(value * 3)
      },
      sink: c,
      sources: [a],
    })

    r.connect<[number, number]>({
      map: (done) => (bVal, cVal) => {
        done(bVal + cVal)
      },
      sink: d,
      sources: [b, c],
    })

    const spy = vi.fn()
    r.sub(d, spy)
    r.pub(a, 2)

    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith(10)
  })

  it('handles multiple conditional execution paths', () => {
    const a = Signal<number>()
    const b = Signal<number>()
    const c = Signal<number>()
    const d = Signal<number>()

    r.connect<[number]>({
      map: (done) => (value) => {
        if (value % 2 === 0) {
          done(value)
        }
      },
      sink: c,
      sources: [a],
    })

    r.connect<[number]>({
      map: (done) => (value) => {
        if (value % 2 === 0) {
          done(value)
        }
      },
      sink: c,
      sources: [b],
    })

    r.connect<[number]>({
      map: (done) => (value) => {
        done(value * 2)
      },
      sink: d,
      sources: [c],
    })

    const spy = vi.fn()
    r.sub(c, spy)
    const spy2 = vi.fn()
    r.sub(d, spy2)

    r.pubIn({
      [a]: 2,
      [b]: 3,
    })
    expect(spy).toHaveBeenCalledWith(2)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy2).toHaveBeenCalledWith(4)
    expect(spy2).toHaveBeenCalledTimes(1)

    r.pubIn({
      [a]: 3,
      [b]: 4,
    })
    expect(spy).toHaveBeenCalledWith(4)
    expect(spy).toHaveBeenCalledTimes(2)
    expect(spy2).toHaveBeenCalledWith(8)
    expect(spy2).toHaveBeenCalledTimes(2)
  })

  it('handles pull dependencies', () => {
    const a = Signal<number>()
    const b = Signal<number>()
    const c = Signal<number>()
    const d = Signal<number>()
    const e = Signal<number>()
    const f = Signal<number>()
    const g = Signal<number>()
    const h = Signal<number>()

    r.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: b,
      sources: [a],
    })

    r.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: c,
      sources: [b],
    })

    r.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: d,
      sources: [c],
    })

    r.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: e,
      sources: [d],
    })

    r.connect<[number, number]>({
      map: (done) => (aVal, eVal) => {
        done(aVal + eVal + 1)
      },
      pulls: [e],
      sink: f,
      sources: [a],
    })

    r.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: g,
      sources: [f],
    })

    r.connect<[number]>({
      map: (done) => (value) => {
        done(value + 1)
      },
      sink: h,
      sources: [g],
    })

    const spy = vi.fn()
    r.sub(f, spy)
    r.pub(a, 1)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(spy).toHaveBeenCalledWith(7)
  })

  it('supports conditional connections', () => {
    const a = Signal<number>()
    const b = Signal<number>()

    r.connect<[number]>({
      map: (done) => (value) => {
        if (value % 2 === 0) {
          done(value)
        }
      },
      sink: b,
      sources: [a],
    })

    const spy = vi.fn()
    r.sub(b, spy)
    r.pub(a, 1)
    r.pub(a, 2)
    r.pub(a, 3)
    r.pub(a, 4)

    expect(spy).toHaveBeenCalledWith(2)
    expect(spy).not.toHaveBeenCalledWith(3)
    expect(spy).not.toHaveBeenCalledWith(1)
    expect(spy).toHaveBeenCalledWith(4)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('canceled connection cancels further execution', () => {
    const a = Signal<number>()
    const b = Signal<number>()
    const c = Signal<number>()
    const d = Signal<number>()

    r.connect<[number]>({
      map: (done) => (value) => {
        if (value % 2 === 0) {
          done(value)
        }
      },
      sink: b,
      sources: [a],
    })

    r.connect({
      map: (done) => (value) => {
        done(value)
      },
      sink: c,
      sources: [b],
    })

    r.connect({
      map: (done) => (value) => {
        done(value)
      },
      sink: d,
      sources: [c],
    })

    const spy = vi.fn()
    r.sub(d, spy)
    r.pub(a, 1)
    r.pub(a, 2)
    r.pub(a, 3)
    r.pub(a, 4)

    expect(spy).toHaveBeenCalledWith(2)
    expect(spy).not.toHaveBeenCalledWith(3)
    expect(spy).not.toHaveBeenCalledWith(1)
    expect(spy).toHaveBeenCalledWith(4)
    expect(spy).toHaveBeenCalledTimes(2)
  })

  it('supports publishing in multiple nodes with a single call', () => {
    const a = Signal<number>()
    const b = Signal<number>()
    const c = Signal<number>()

    r.connect<[number, number]>({
      map: (done) => (aVal, bVal) => {
        done(aVal + bVal)
      },
      sink: c,
      sources: [a, b],
    })

    const spy = vi.fn()
    r.sub(c, spy)
    r.pubIn({ [a]: 2, [b]: 3 })

    expect(spy).toHaveBeenCalledWith(5)
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('notifies a distinct cell and its dependents once when two sources emit the same new value', () => {
    const a = Signal<number>()
    const b = Signal<number>()
    const cell = Cell(0)
    const derived = Cell(0)
    r.link(a, cell)
    r.link(b, cell)
    r.connect({
      map: (done) => (value: number) => {
        done(value * 2)
      },
      sink: derived,
      sources: [cell],
    })
    const spy = vi.fn()
    const derivedSpy = vi.fn()
    r.sub(cell, spy)
    r.sub(derived, derivedSpy)

    r.pubIn({ [a]: 0, [b]: 0 })
    expect(spy).not.toHaveBeenCalled()
    expect(derivedSpy).not.toHaveBeenCalled()

    r.pubIn({ [a]: 1, [b]: 1 })
    expect(r.getValue(cell)).toEqual(1)
    expect(r.getValue(derived)).toEqual(2)
    expect(spy).toHaveBeenCalledExactlyOnceWith(1)
    expect(derivedSpy).toHaveBeenCalledExactlyOnceWith(2)

    r.pubIn({ [b]: 1, [a]: 1 })
    expect(spy).toHaveBeenCalledTimes(1)
    expect(derivedSpy).toHaveBeenCalledTimes(1)
  })

  it('notifies a cell when a later candidate is equal according to its custom comparator', () => {
    const a = Signal<{ id: number; label: string }>()
    const b = Signal<{ id: number; label: string }>()
    const cell = Cell({ id: 0, label: 'initial' }, undefined, (previous, next) => previous?.id === next.id)
    const spy = vi.fn()
    r.link(a, cell)
    r.link(b, cell)
    r.sub(cell, spy)

    const first = { id: 1, label: 'first' }
    const second = { id: 1, label: 'second' }
    r.pubIn({ [a]: first, [b]: second })

    expect(r.getValue(cell)).toBe(first)
    expect(spy).toHaveBeenCalledExactlyOnceWith(first)
  })

  it('emits a distinct signal once when two sources publish the same value in a single cycle', () => {
    const a = Signal<number>()
    const b = Signal<number>()
    const signal = Signal<number>(undefined, true)
    const spy = vi.fn()
    r.link(a, signal)
    r.link(b, signal)
    r.sub(signal, spy)

    r.pubIn({ [a]: 1, [b]: 1 })

    expect(spy).toHaveBeenCalledExactlyOnceWith(1)
  })

  it('pulls from stateful nodes', () => {
    const a = Cell('foo')
    const b = Signal()
    const c = Signal()

    r.connect<[number, number]>({
      map: (done) => (bVal, aVal) => {
        done(aVal + bVal)
      },
      pulls: [a],
      sink: c,
      sources: [b],
    })

    const spy = vi.fn()
    r.sub(c, spy)
    r.pub(b, 'bar')
    expect(spy).toHaveBeenCalledWith('foobar')
  })

  it('does not recall subscriptions for distinct stateful nodes', () => {
    const a = Cell('foo')
    const spy = vi.fn()
    r.sub(a, spy)
    r.pub(a, 'foo')

    expect(spy).toHaveBeenCalledTimes(0)
  })

  it('does not recall subscriptions for distinct stateful child nodes', () => {
    const a = Cell('bar')
    const b = Cell('foo')
    const spy = vi.fn()
    r.connect({
      map: (value) => value,
      sink: b,
      sources: [a],
    })
    r.sub(b, spy)
    r.pub(a, 'foo')
    r.pub(a, 'foo')

    expect(spy).toHaveBeenCalledTimes(0)
  })

  it('supports custom comparator when distinct flag is set', () => {
    const a = Cell(
      { id: 'foo' },
      () => {
        // noop
      },
      (current, next) => (current === undefined ? false : current.id === next.id)
    )
    const spy = vi.fn()
    r.sub(a, spy)
    r.pub(a, { id: 'foo' })

    expect(spy).toHaveBeenCalledTimes(0)
  })

  it('supports subscribing to multiple nodes', () => {
    const a = Cell('bar')
    const b = Cell('foo')
    const spy = vi.fn()
    r.connect({
      map: (value) => value,
      sink: b,
      sources: [a],
    })

    r.subMultiple([a, b], spy)

    r.pubIn({
      [a]: 'qux',
      [b]: 'mu',
    })

    expect(spy).toHaveBeenCalledWith(['qux', 'mu'])
    expect(spy).toHaveBeenCalledTimes(1)
  })

  it('pubs subscription for multiple keys when one is updated', () => {
    const a = Cell('1')
    const b = Cell('2')
    const spy = vi.fn()
    r.subMultiple([a, b], spy)
    r.pub(a, '2')
    expect(spy).toHaveBeenCalledWith(['2', '2'])
    expect(spy).toHaveBeenCalledTimes(1)
  })
})

describe('singleton subscription', () => {
  it('calls the subscription', () => {
    const r = new Realm()
    const a = Signal<number>()
    const spy1 = vi.fn()
    r.singletonSub(a, spy1)
    r.pub(a, 2)
    expect(spy1).toHaveBeenCalledWith(2)
  })

  it('replaces the subscription', () => {
    const r = new Realm()
    const a = Signal<number>()
    const spy1 = vi.fn()
    const spy2 = vi.fn()
    r.singletonSub(a, spy1)
    r.pub(a, 2)
    r.singletonSub(a, spy2)
    r.pub(a, 3)
    expect(spy1).toHaveBeenCalledTimes(1)
    expect(spy2).toHaveBeenCalledTimes(1)
  })

  it('returns an unsubscribe handler', () => {
    const r = new Realm()
    const a = Signal<number>()
    const spy1 = vi.fn()
    const unsub = r.singletonSub(a, spy1)
    r.pub(a, 2)
    unsub()
    r.pub(a, 3)
    expect(spy1).toHaveBeenCalledTimes(1)
  })

  it('supports changing a cell value', () => {
    const r = new Realm()
    const a = Cell(1)
    const b = Signal<number>()

    r.changeWith(a, b, (aVal, bVal) => aVal + bVal)
    r.pub(b, 2)
    expect(r.getValue(a)).toEqual(3)
    r.pub(b, 2)
    expect(r.getValue(a)).toEqual(5)
  })

  it('supports creating transformer nodes', () => {
    const r = new Realm()
    const a = Cell('foo')
    const s = Signal<number>()
    const b = r.transformer(
      map((x: number) => x + 1),
      map((x) => `foo${x}`)
    )

    r.link(s, b(a))
    r.pub(s, 2)
    expect(r.getValue(a)).toEqual('foo3')
  })

  it('supports promise resolution', async () => {
    const r = new Realm()
    const a = Cell<'error' | 'loaded' | 'loading' | 'none'>('none')
    const s = Signal<number>()

    r.link(
      r.pipe(
        s,
        map((val) => {
          return new Promise<string>((resolve, reject) => {
            if (val === 2) {
              resolve('loaded')
            } else {
              reject(new Error('something went wrong'))
            }
          })
        }),
        handlePromise(
          () => 'loading',
          (value) => value,
          (error) => error
        )
      ),
      a
    )

    r.pub(s, 2)
    await new Promise((resolve) => {
      setTimeout(resolve, 0)
    })
    expect(r.getValue(a)).toEqual('loaded')

    r.pub(s, 3)
    await new Promise((resolve) => {
      setTimeout(resolve, 0)
    })
    expect(r.getValue(a)).toMatchObject(new Error('something went wrong'))
  })
})

describe('Derived cell', () => {
  it('creates a derived cell', () => {
    const foo$ = Cell('foo')
    const bar$ = DerivedCell('foo-bar', () =>
      pipe(
        foo$,
        map((val) => `${val}-bar`)
      )
    )
    const r = new Realm()
    r.register(bar$)
    r.pub(foo$, 'baz')
    expect(r.getValue(bar$)).toEqual('baz-bar')
  })
})

describe('nested publication', () => {
  let r: Realm
  beforeEach(() => {
    r = new Realm()
  })

  it('recomputes outer-cycle nodes from the value a nested cycle published', () => {
    const count$ = Cell(0)
    const result$ = Cell<[boolean, number]>([false, 0])
    const overLimit$ = r.pipe(
      count$,
      map((count) => count > 10)
    )
    r.link(r.pipe(overLimit$, withLatestFrom(count$)), result$)
    r.sub(overLimit$, (overLimit) => {
      if (overLimit) {
        r.pub(count$, 10)
      }
    })

    r.pub(count$, 20)

    expect(r.getValue(count$)).toEqual(10)
    expect(r.getValue(result$)).toEqual([false, 10])
  })

  it('recomputes from the nested value when the cell is a root of the outer publication', () => {
    const value$ = Cell('initial')
    const trigger$ = Signal<number>()
    const combined$ = r.combineCells(value$, trigger$)
    r.sub(trigger$, () => {
      r.pub(value$, 'nested')
    })

    r.pubIn({ [value$]: 'outer', [trigger$]: 1 })

    expect(r.getValue(value$)).toEqual('nested')
    expect(r.getValue(combined$)).toEqual(['nested', 1])
  })

  it('updates every outer cycle when publications nest more than one level', () => {
    const value$ = Cell('initial')
    const first$ = Signal<number>()
    const second$ = Signal<number>()
    const combined$ = r.combineCells(value$, first$)
    r.sub(first$, () => {
      r.pub(second$, 1)
    })
    r.sub(second$, () => {
      r.pub(value$, 'nested')
    })

    r.pubIn({ [value$]: 'outer', [first$]: 1 })

    expect(r.getValue(combined$)).toEqual(['nested', 1])
  })

  it('keeps the outer-cycle value when the outer cycle writes the cell after the nested cycle', () => {
    const value$ = Cell('initial')
    const trigger$ = Signal<number>()
    r.sub(trigger$, () => {
      r.pub(value$, 'nested')
    })
    r.link(
      r.pipe(
        trigger$,
        map(() => 'outer')
      ),
      value$
    )

    r.pub(trigger$, 1)

    expect(r.getValue(value$)).toEqual('outer')
  })

  it('emits a signal from the outer cycle after a nested cycle emitted the same value', () => {
    const command$ = Signal<string>()
    const trigger$ = Signal<number>()
    const spy = vi.fn()
    r.sub(command$, spy)
    r.sub(trigger$, () => {
      r.pub(command$, 'scroll')
    })
    r.link(
      r.pipe(
        trigger$,
        map(() => 'scroll')
      ),
      command$
    )

    r.pub(trigger$, 1)

    expect(spy).toHaveBeenCalledTimes(2)
  })

  describe('of a signal that the outer cycle emitted', () => {
    const add$ = Signal<number>()
    const total$ = Cell(0)

    it('processes each published value once', () => {
      r.changeWith(total$, add$, (total, amount) => total + amount)
      r.sub(add$, (amount) => {
        if (amount === 1) {
          r.pub(add$, 2)
        }
      })

      r.pub(add$, 1)

      expect(r.getValue(total$)).toEqual(3)
    })

    it('processes each value once when the subscriber reads a signal derived from the published one', () => {
      const doubled$ = r.pipe(
        add$,
        map((amount) => amount * 2)
      )
      r.changeWith(total$, doubled$, (total, amount) => total + amount)
      r.sub(doubled$, (amount) => {
        if (amount === 2) {
          r.pub(add$, 2)
        }
      })

      r.pub(add$, 1)

      expect(r.getValue(total$)).toEqual(6)
    })

    it('refreshes a signal whose command was replaced by a cell value in the same cycle', () => {
      const cell$ = Cell(0)
      const merged$ = Signal<number>()
      const result$ = Cell(0)
      r.link(add$, merged$)
      r.link(cell$, merged$)
      r.link(merged$, result$)
      r.sub(merged$, (value) => {
        if (value === 1) {
          r.pub(cell$, 2)
        }
      })

      r.pubIn({ [add$]: 10, [cell$]: 1 })

      expect(r.getValue(cell$)).toEqual(2)
      expect(r.getValue(result$)).toEqual(2)
    })

    it('does not repeat a nested value in an outer emission that came from a cell', () => {
      const offset$ = Cell(0)
      const input$ = Signal<number>()
      r.link(offset$, input$)
      r.link(add$, input$)
      r.changeWith(total$, input$, (total, amount) => total + amount)
      r.sub(input$, (amount) => {
        if (amount === 1) {
          r.pub(add$, 10)
        }
      })

      r.pub(offset$, 1)

      expect(r.getValue(total$)).toEqual(11)
    })
  })
})
