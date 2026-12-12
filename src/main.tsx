import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'
import Preview from './screens/Preview'

/* #preview shows all 16 auras on one page (see src/screens/Preview.tsx). Everything else runs the app. */
const Root = () => (location.hash === '#preview' ? <Preview /> : <App />)
createRoot(document.getElementById('root')!).render(<Root />)
addEventListener('hashchange', () => location.reload())
