import * as React from 'react'

import { TableVirtuoso } from '../src'

import type { TableComponents } from '../src'

/**
 * Issue #644: a custom `TableBody` may render a `div` instead of a `tbody`.
 * Checked by `pnpm typecheck` (this file is not a runtime vitest case).
 */
export const inlineDivTableBodyUsage = (
  <TableVirtuoso
    components={{
      TableBody: React.forwardRef((props, ref: React.ForwardedRef<HTMLDivElement>) => <div ref={ref} {...props} />),
    }}
    data={[1]}
  />
)

const DivTableBody: TableComponents<unknown, unknown, HTMLDivElement>['TableBody'] = React.forwardRef(function DivTableBody(
  { children, style },
  ref
) {
  return (
    <div ref={ref} style={style}>
      {children}
    </div>
  )
})

const TbodyTableBody: TableComponents['TableBody'] = React.forwardRef(function TbodyTableBody({ children, style }, ref) {
  return (
    <tbody ref={ref} style={style}>
      {children}
    </tbody>
  )
})

export const inlineTbodyTableBodyUsage = (
  <TableVirtuoso components={{ TableBody: React.forwardRef((props, ref) => <tbody {...props} ref={ref} />) }} data={[1]} />
)

type Equals<A, B> = (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false

type TableBodyRef<El extends HTMLDivElement | HTMLTableSectionElement> = React.ComponentProps<
  NonNullable<TableComponents<unknown, unknown, El>['TableBody']>
>['ref']

// The forwarded ref stays typed to the chosen host element (and not `any`), with `tbody` as the default.
export const divTableBodyRefStaysChecked: Equals<TableBodyRef<HTMLDivElement>, React.Ref<HTMLDivElement> | undefined> = true
export const defaultTableBodyRefStaysChecked: Equals<
  React.ComponentProps<NonNullable<TableComponents['TableBody']>>['ref'],
  React.Ref<HTMLTableSectionElement> | undefined
> = true

export const typedDivTableBodyUsage = <TableVirtuoso components={{ TableBody: DivTableBody }} data={[1]} />

export const typedTbodyTableBodyUsage = <TableVirtuoso components={{ TableBody: TbodyTableBody }} data={[1]} />

export { DivTableBody, TbodyTableBody }
