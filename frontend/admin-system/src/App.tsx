import { ConfigProvider } from 'antd'
import { RouterProvider } from 'react-router-dom'

import router from '@/router'

function App() {
  return (
    <ConfigProvider
      theme={{
        token: {
          // 主题主色，按钮、输入框聚焦时使用
          colorPrimary: '#1677ff',
        },
      }}
    >
      <RouterProvider router={router} />
    </ConfigProvider>
  )
}

export default App