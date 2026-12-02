import { useLayoutEffect, useRef, useState } from 'react'
import { getResponseEffectAccent, getResponseEffectConfig } from './responseEffectConfig.js'
import { getAnchorShiftX, getVisibleSceneWindow } from './sceneWindow.js'
import { getResponseEffectComponent } from './registry.js'
import { ResponseEffectFrame, ResponseEffectHighlight } from './ResponseEffectParts.jsx'

/** Shifts the effect sideways into the visible part of the sliced scene. No shift when unmeasurable (jsdom). */
function VisibleWindowPlacement({ anchor, children }) {
  const ref = useRef(null)
  const [shiftX, setShiftX] = useState(0)
  useLayoutEffect(() => {
    const rect = ref.current?.ownerSVGElement?.getBoundingClientRect?.()
    if (!rect) return
    setShiftX(getAnchorShiftX(anchor, getVisibleSceneWindow(rect.width, rect.height)))
  }, [anchor])
  return (
    <g ref={ref} transform={shiftX ? `translate(${shiftX.toFixed(1)} 0)` : undefined}>
      {children}
    </g>
  )
}

/**
 * Mounts the one running response effect (or its reduced-motion highlight) inside the City_Scene svg.
 * Holds no timer: useResponseEffect owns when `effect` appears and clears. The token is the React key, so a
 * newer accepted Deploy replaces the running effect and restarts it.
 * @param {{effect:{id:string, token:number}|null, animateLoops:boolean}} props
 */
export default function ResponseEffectLayer({ effect, animateLoops }) {
  if (!effect) return null
  const config = getResponseEffectConfig(effect.id)
  const Effect = getResponseEffectComponent(effect.id)
  if (!config || !Effect) return null
  const color = getResponseEffectAccent(effect.id)
  if (!animateLoops) {
    return (
      <ResponseEffectFrame key={effect.token} id={effect.id} token={effect.token} mode="highlight">
        <VisibleWindowPlacement anchor={config.anchor}>
          <ResponseEffectHighlight anchor={config.anchor} color={color} />
        </VisibleWindowPlacement>
      </ResponseEffectFrame>
    )
  }
  return (
    <ResponseEffectFrame key={effect.token} id={effect.id} token={effect.token} mode="motion">
      <VisibleWindowPlacement anchor={config.anchor}>
        <Effect config={config} color={color} />
      </VisibleWindowPlacement>
    </ResponseEffectFrame>
  )
}
