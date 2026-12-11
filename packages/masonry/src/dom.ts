import { Cell, combine, DerivedCell, map, pipe } from '@virtuoso.dev/gurx'

export const scrollTop$ = Cell(0)

export const viewportHeight$ = Cell(0)

export const viewportWidth$ = Cell(0)

export const scrollHeight$ = Cell(0)

export const listOffset$ = Cell(0)

export const useWindowScroll$ = Cell(false)

export const customScrollParent$ = Cell<HTMLElement | null>(null)

export const visibleListHeight$ = DerivedCell(0, () => {
  return pipe(
    combine(viewportHeight$, useWindowScroll$, customScrollParent$, listOffset$),
    map(([viewportHeight, useWindowScroll, customScrollParent, listOffset]) => {
      const result = useWindowScroll || customScrollParent !== null ? viewportHeight - Math.max(listOffset, 0) : viewportHeight
      return result
    })
  )
})
