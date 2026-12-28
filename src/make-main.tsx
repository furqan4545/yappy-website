import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import './index.css'
import './make.css'
import { Make } from './Make'

const root = document.getElementById('root')!
const app = <StrictMode><Make /></StrictMode>
if (root.firstElementChild) hydrateRoot(root, app); else createRoot(root).render(app)
