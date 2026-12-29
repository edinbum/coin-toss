import { useEffect, useRef, useState } from 'react'
import { AppShell, AppHeader, ContentContainer, Button } from '@mobius/ui'

const FLIP_MS = 1100
const RECENT_SHOWN = 10

const CSS = `
  .ct-stage {
    display: flex; flex-direction: column; align-items: center; justify-content: center;
    gap: 28px; min-height: min(560px, calc(100dvh - 120px)); padding: 16px 0; text-align: center;
  }
  .ct-coin-button {
    width: 208px; height: 208px; padding: 0; border: 0; border-radius: 50%;
    background: none; cursor: pointer; perspective: 900px; touch-action: manipulation;
  }
  .ct-coin-button:focus-visible { outline: 3px solid var(--accent); outline-offset: 8px; }
  .ct-coin {
    position: relative; display: block; width: 100%; height: 100%;
    transform-style: preserve-3d; transition: transform ${FLIP_MS}ms cubic-bezier(.2,.7,.2,1);
  }
  .ct-toss { display: block; width: 100%; height: 100%; transform-style: preserve-3d; }
  .ct-toss[data-flipping="true"] { animation: ct-toss ${FLIP_MS}ms ease-in-out; }
  @keyframes ct-toss { 45% { transform: translateY(-56px) scale(1.06); } }
  /* mobius-ui: allow - the coin is the app's own artwork, gold in both themes */
  .ct-face {
    position: absolute; inset: 0; display: grid; place-items: center; border-radius: 50%;
    backface-visibility: hidden; -webkit-backface-visibility: hidden;
    color: #6b4300; font: 800 84px/1 var(--font); /* mobius-ui: allow */
    background: radial-gradient(circle at 34% 28%, #ffe9a3, #f5bf3c 58%, #d99a1c); /* mobius-ui: allow */
    box-shadow: inset 0 0 0 9px #e0a526, inset 0 0 0 12px #ffe08a; /* mobius-ui: allow */
  }
  .ct-tails {
    transform: rotateX(180deg); color: #3d4654; /* mobius-ui: allow */
    background: radial-gradient(circle at 34% 28%, #ffffff, #c5ccd6 58%, #98a2b0); /* mobius-ui: allow */
    box-shadow: inset 0 0 0 9px #a7b0bd, inset 0 0 0 12px #eef1f5; /* mobius-ui: allow */
  }
  .ct-result { margin: 0; min-height: 40px; font-size: 32px; line-height: 40px; font-weight: 700; color: var(--text); }
  .ct-tally { margin: 0; min-height: 24px; font-size: 16px; line-height: 24px; color: var(--muted); font-variant-numeric: tabular-nums; }
  .ct-recent { display: flex; justify-content: center; gap: 6px; min-height: 24px; margin: 12px 0 0; padding: 0; list-style: none; }
  .ct-recent li {
    display: grid; place-items: center; width: 24px; height: 24px; border-radius: 50%;
    font-size: 12px; font-weight: 700;
  }
  .ct-recent .is-heads { background: #f5bf3c; color: #6b4300; } /* mobius-ui: allow */
  .ct-recent .is-tails { background: #c5ccd6; color: #3d4654; } /* mobius-ui: allow */
  .ct-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 12px; }
  @media (max-height: 520px) {
    .ct-stage { gap: 10px; min-height: 0; padding: 0; }
    .ct-coin-button { width: 112px; height: 112px; }
    .ct-face { font-size: 46px; }
    .ct-recent { margin-top: 6px; }
  }
  @media (prefers-reduced-motion: reduce) {
    .ct-coin { transition: none; }
    .ct-toss[data-flipping="true"] { animation: none; }
  }
`

function tossCoin() {
  return crypto.getRandomValues(new Uint8Array(1))[0] % 2 === 0 ? 'heads' : 'tails'
}

export default function App() {
  const [side, setSide] = useState(null)
  const [turn, setTurn] = useState(0)
  const [flipping, setFlipping] = useState(false)
  const [tosses, setTosses] = useState([])
  const timer = useRef(null)

  useEffect(() => () => clearTimeout(timer.current), [])

  function flip() {
    if (flipping) return
    const next = tossCoin()
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Four full spins, then on to the half turn that shows the new side.
    setTurn((now) => now - (now % 360) + 1440 + (next === 'tails' ? 180 : 0))
    setFlipping(true)
    timer.current = setTimeout(() => {
      setSide(next)
      setTosses((now) => [...now, next])
      setFlipping(false)
    }, still ? 0 : FLIP_MS)
  }

  function startOver() {
    setSide(null)
    setTurn(0)
    setTosses([])
  }

  const total = tosses.length
  const heads = tosses.filter((toss) => toss === 'heads').length
  const firstShown = Math.max(0, total - RECENT_SHOWN)
  const result = flipping ? 'Flipping…' : side === 'heads' ? 'Heads' : side === 'tails' ? 'Tails' : 'Heads or tails?'

  return (
    <AppShell header={<AppHeader title="Coin Toss" />}>
      <style>{CSS}</style>
      <ContentContainer>
        <div className="ct-stage">
          <button type="button" className="ct-coin-button" aria-label="Toss the coin" onClick={flip}>
            <span className="ct-toss" data-flipping={flipping} aria-hidden="true">
              <span className="ct-coin" style={{ transform: `rotateX(${turn}deg)` }}>
                <span className="ct-face">H</span>
                <span className="ct-face ct-tails">T</span>
              </span>
            </span>
          </button>
          <div>
            <p className="ct-result" role="status">{result}</p>
            <p className="ct-tally">{total ? `Heads ${heads} · Tails ${total - heads}` : 'Tap the coin to find out.'}</p>
            <ol className="ct-recent" aria-label="Last tosses, newest last">
              {tosses.slice(firstShown).map((toss, index) => (
                <li key={firstShown + index} className={`is-${toss}`} aria-label={toss}>{toss === 'heads' ? 'H' : 'T'}</li>
              ))}
            </ol>
          </div>
          <div className="ct-actions">
            <Button variant="strong" size="lg" onClick={flip}>Toss</Button>
            <Button variant="ghost" size="lg" onClick={startOver} disabled={flipping || !total}>Start over</Button>
          </div>
        </div>
      </ContentContainer>
    </AppShell>
  )
}
