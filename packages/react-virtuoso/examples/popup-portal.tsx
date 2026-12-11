import * as React from 'react'
import { createPortal } from 'react-dom'

import { Virtuoso } from '../src'

import type { ScrollerProps } from '../src'

function PopupPortal({ children }: { children: React.ReactNode }) {
  const [popup, setPopup] = React.useState<null | Window>(null)
  React.useEffect(() => () => popup?.close(), [popup])

  return (
    <>
      <button onClick={() => setPopup(window.open())}>Open list</button>
      {popup && createPortal(children, popup.document.body)}
    </>
  )
}

const itemContent = (index: number) => <div style={{ height: 30 }}>Item {index}</div>

export function Example() {
  return (
    <PopupPortal>
      <Virtuoso itemContent={itemContent} style={{ height: 300 }} totalCount={100} />
    </PopupPortal>
  )
}

export function CustomScrollParent() {
  const [parent, setParent] = React.useState<HTMLDivElement | null>(null)

  return (
    <PopupPortal>
      <div data-testid="scroll-parent" ref={setParent} style={{ height: 150, overflow: 'auto' }}>
        {parent && <Virtuoso customScrollParent={parent} itemContent={itemContent} totalCount={100} />}
      </div>
    </PopupPortal>
  )
}

export function InitialIndex() {
  return (
    <PopupPortal>
      <Virtuoso initialTopMostItemIndex={60} itemContent={itemContent} style={{ height: 300 }} totalCount={100} />
    </PopupPortal>
  )
}

export function FixedHeightInitialIndex() {
  return (
    <PopupPortal>
      <Virtuoso fixedItemHeight={30} initialTopMostItemIndex={60} itemContent={itemContent} style={{ height: 300 }} totalCount={100} />
    </PopupPortal>
  )
}

// Libraries that wrap a scroll container may hand the element to the forwarded ref only after mount.
const EffectRefScroller = React.forwardRef<HTMLDivElement, ScrollerProps>(function EffectRefScroller(props, ref) {
  const elementRef = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (typeof ref === 'function') {
      ref(elementRef.current)
    } else if (ref) {
      ref.current = elementRef.current
    }
  }, [ref])
  return <div {...props} ref={elementRef} />
})

const effectRefComponents = { Scroller: EffectRefScroller }

export function EffectRefScrollerInitialIndex() {
  return (
    <PopupPortal>
      <Virtuoso
        components={effectRefComponents}
        initialTopMostItemIndex={60}
        itemContent={itemContent}
        style={{ height: 300 }}
        totalCount={100}
      />
    </PopupPortal>
  )
}

export function EffectRefScrollerWindowScroll() {
  return (
    <PopupPortal>
      <Virtuoso components={effectRefComponents} itemContent={itemContent} totalCount={100} useWindowScroll />
    </PopupPortal>
  )
}
