import WatchDemo from './WatchDemo.jsx'
import { themes } from './themes.js'
import './Home.css'

const bedrooms = [
  ['scandinavian', 'Pale oak bed and bench under woven pendant lights'],
  ['minimalist', 'Low platform bed beside a single lamp in warm sunlight'],
  ['boho', 'Terracotta bedroom with macramé wall art and hanging plants'],
  ['modern', 'Upholstered charcoal bed with paired lights and panelled walls'],
  ['industrial', 'Black metal bed against exposed brick beside a factory window'],
]

export default function Home({ onChoose }) {
  return (
    <main className="studio home">
      <header>
        <img src="/logo.svg" alt="" width="36" height="36" />
        Bedroom studio
        <WatchDemo/>
        <a className="home-link" href="#studio">Open studio</a>
      </header>
      <section aria-label="Bedroom design examples">
        <div className="home-copy">
          <div className="label">Bedroom styles</div>
          <h1>Design <em>your bedroom</em></h1>
        </div>
        <div className="bedroom-gallery">
          {bedrooms.map(([style, description]) => (
            <a key={style} href="#studio" onClick={() => onChoose(style)}>
              <img src={`/bedrooms/${style}.jpg`} alt={description} />
              <span>{themes[style].name} <span aria-hidden="true">↗</span></span>
            </a>
          ))}
        </div>
      </section>
      <section className="invitation">
        <div>
          <h2>Your room, redesigned</h2>
        </div>
        <a href="#studio" className="studio-link">Contact the AI assistant <span aria-hidden="true">→</span></a>
      </section>
    </main>
  )
}
