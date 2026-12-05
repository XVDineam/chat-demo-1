import { createRoot } from 'react-dom/client'
import { App } from './app/App.js'
import { setupTheme } from './app/theme.js'
import { ensureKatex } from './services/markdown/katex.js'
import './app/theme.css'
import './app/global.css'
// 强行注入 favicon
const link = document.createElement('link');
link.rel = 'icon';
link.type = 'image/png';
// 使用你的 GitHub Pages 绝对完整路径
link.href = '/chat-demo-1/my-icon.png?v=2'; 
document.head.appendChild(link);

ensureKatex()
setupTheme()

createRoot(document.getElementById('root') as HTMLElement).render(<App />)
