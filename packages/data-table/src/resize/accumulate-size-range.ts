import { findMaxKeyValue } from '../sizing/AATree'

import type { SizeRange } from '../interfaces'
import type { AANode } from '../sizing/AATree'

/**
 * Adds the measured size of a row to `results`, unless the row already renders that size and the size
 * tree stores no other size for it.
 *
 * A row past the measured ranges renders the size of the synthetic tail, which the size tree does not
 * store. If such a row is skipped, a later range insert can move an older tree value onto it. The
 * row's height then does not change again, so no resize notification corrects the stored size.
 */
export function accumulateSizeRange(results: SizeRange[], element: HTMLElement, size: number, sizeTree: AANode): void {
  if (element.dataset.index === undefined) {
    return
  }

  const index = Number.parseInt(element.dataset.index, 10)
  const knownSize = Number.parseFloat(element.dataset.knownSize ?? '')
  const storedSize = findMaxKeyValue(sizeTree, index)[1]
  const isGroupRow = element.dataset.groupRow !== undefined

  if (size === knownSize && (storedSize === undefined || storedSize === knownSize) && !isGroupRow) {
    return
  }

  const lastResult = results.at(-1)
  if (results.length === 0 || lastResult?.size !== size || lastResult.endIndex !== index - 1) {
    results.push({ endIndex: index, size, startIndex: index })
  } else {
    lastResult.endIndex++
  }
}
