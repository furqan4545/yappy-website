import { renderToString } from 'react-dom/server'
import { App } from './App'
import { Make } from './Make'
export const render = () => renderToString(<App />)
export const renderMake = () => renderToString(<Make />)
