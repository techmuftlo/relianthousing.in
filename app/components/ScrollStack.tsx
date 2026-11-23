import { type ReactNode, useEffect, useRef } from "react"
import Lenis from "@studio-freight/lenis";
import "./styles/ScrollStack.css"

type ScrollStackProps = {
  children: ReactNode[]
}

export default function ScrollStack({ children }: ScrollStackProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const lenis = new Lenis({
      lerp: 0.08,
    })

    function raf(time: number) {
      lenis.raf(time)
      requestAnimationFrame(raf)
    }

    requestAnimationFrame(raf)
    return () => lenis.destroy()
  }, [])

  return (
    <div ref={containerRef} className="scroll-stack">
      {children.map((child, index) => (
        <div
          key={index}
          className="scroll-stack-sticky"
          style={{ zIndex: children.length + index }}
        >
          {child}
        </div>
      ))}
    </div>
  )
}

export function ScrollStackItem({ children }: { children: ReactNode }) {
  return <div className="scroll-stack-item">{children}</div>
}
