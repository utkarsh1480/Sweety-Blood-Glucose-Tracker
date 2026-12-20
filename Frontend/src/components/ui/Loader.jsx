import { createPortal } from 'react-dom'
import './loader.css'

function Loader({ label = 'Loading…' }) {
  return createPortal(
    <div className="sweety-loader" role="status">
      <div className="sweety-loader-card">
        {/* Sweety's droplet, with its white highlight animated around the centre. */}
        <svg aria-hidden="true" viewBox="0 0 32 36" width="30" height="34" fill="none">
          <path fill="currentColor" d="M16 1C13 6 3 15 3 22a13 13 0 0 0 26 0C29 15 19 6 16 1Z" />
          <path className="sweety-loader-highlight" d="M14 29c5 1.4 9-2.1 9-6.5"
            stroke="var(--card)" strokeWidth="2.6" strokeLinecap="round" />
        </svg>
        {label}
      </div>
    </div>,
    document.body
  )
}

export default Loader
