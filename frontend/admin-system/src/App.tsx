import { useState } from 'react'
import { Button, ConfigProvider, Typography } from 'antd'

function App() {
  const [count, setCount] = useState(0)

  return (
    <ConfigProvider theme={{ token: { colorPrimary: '#1677ff' } }}>
      <main style={{ maxWidth: 720, margin: '0 auto', padding: 24 }}>
        <Typography.Title level={2}>Twitter Forum</Typography.Title>
        <Typography.Paragraph>前端运行正常。</Typography.Paragraph>
        <Button type="primary" onClick={() => setCount((c) => c + 1)}>
          点击次数：{count}
        </Button>
      </main>
    </ConfigProvider>
  )
}

export default App