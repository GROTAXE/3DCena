import { useId } from 'react'
import './logo.css'

import { core, dee, letters, rim, three } from '../logoPaths'

function Wordmark() {
  return <path transform="translate(74 15) skewX(-5)" fillRule="evenodd" clipRule="evenodd" d={letters}/>
}

export function Logo() {
  // Desktop, mobile and the navigation drawer can all be mounted at once.
  const id = useId()
  return <a className="logo" href="#calculator" aria-label="3DCena">
    <svg viewBox="0 0 272 68" width="272" height="68" aria-hidden="true">
      <defs>
        <linearGradient id={id+'-top'} x2="0.8" y2="1">
          <stop stopColor="var(--logo-ice)"/><stop offset="1" stopColor="var(--logo-sky)"/>
        </linearGradient>
        <linearGradient id={id+'-left'} x2=".35" y2="1">
          <stop stopColor="var(--logo-sky)"/><stop offset="1" stopColor="var(--logo-blue)"/>
        </linearGradient>
        <linearGradient id={id+'-right'} x2=".8" y2="1">
          <stop stopColor="var(--logo-blue)"/><stop offset="1" stopColor="var(--logo-deep)"/>
        </linearGradient>
        <clipPath id={id+'-shine'}>
          <path d={three+dee+rim+core} clipRule="evenodd"/>
          <Wordmark/>
        </clipPath>
      </defs>
      <g className="logo-symbol" fillRule="evenodd">
        <path className="logo-outline" pathLength="1" fill="none" stroke="var(--logo-sky)" strokeWidth="1.8"
          d="M30 66 2 50V17L30 1 58 17V50L30 66V33L2 17M30 33 58 17"/>
        <g className="logo-layers">
          <path d={three} fill={'url(#'+id+'-left)'}/>
          <path d={dee} fill={'url(#'+id+'-right)'}/>
        </g>
        <path className="logo-rim" d={rim} fill={'url(#'+id+'-top)'}/>
        <path className="logo-core" d={core} fill="var(--logo-sky)"/>
      </g>
      <g className="logo-type" fill="currentColor"><Wordmark/></g>
      <g clipPath={'url(#'+id+'-shine)'}>
        <path className="logo-glint" d="M-55 0H-28L-58 68H-85Z" fill="var(--logo-sky)"/>
      </g>
    </svg>
  </a>
}
