import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Provider } from 'react-redux'

import './index.css'
import App from './App.tsx'
import { TOKEN_KEY } from '@/api/http'
import { store } from '@/app/store'
import { fetchCurrentUser } from '@/features/auth/authSlice'

// 刷新页面时，如果 localStorage 里还有 Token，
// 就向后端 /users/me 确认它是否仍然有效，并恢复用户信息。
if (localStorage.getItem(TOKEN_KEY)) {
  void store.dispatch(fetchCurrentUser())
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Provider store={store}>
      <App />
    </Provider>
  </StrictMode>,
)