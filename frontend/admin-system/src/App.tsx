import { RouterProvider } from 'react-router-dom'

import router from '@/router'

/**
 * 应用入口。
 *
 * 这里不再套 Ant Design 的 ConfigProvider：
 * - 登录页现在完全由原生表单和自写样式组成；
 * - 动态流页面按需加载时才引入 Ant Design；
 * - 因此未登录用户的首屏不会下载整套组件库。
 */
function App() {
  return <RouterProvider router={router} />
}

export default App
