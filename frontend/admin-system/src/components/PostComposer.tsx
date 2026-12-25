import { useState } from 'react'
import { Button, Card, Input } from 'antd'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { createPost } from '@/features/posts/postsSlice'

// 和后端 PostCreate 的 max_length 保持一致
const MAX_CONTENT_LENGTH = 500

function PostComposer() {
  const dispatch = useAppDispatch()
  const submitting = useAppSelector((state) => state.posts.submitting)
  const [content, setContent] = useState('')

  const trimmed = content.trim()

  const handleSubmit = async () => {
    if (!trimmed || submitting) {
      return
    }

    const result = await dispatch(createPost({ content: trimmed }))

    // 只有发布成功才清空输入框；失败时保留内容让用户重试
    if (createPost.fulfilled.match(result)) {
      setContent('')
    }
  }

  return (
    <Card size="small" style={{ marginBottom: 16 }}>
      <Input.TextArea
        value={content}
        onChange={(event) => setContent(event.target.value)}
        placeholder="分享你的想法…"
        maxLength={MAX_CONTENT_LENGTH}
        showCount
        autoSize={{ minRows: 2, maxRows: 6 }}
        disabled={submitting}
      />

      <div
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginTop: 12,
        }}
      >
        <Button
          type="primary"
          loading={submitting}
          disabled={!trimmed}
          onClick={() => void handleSubmit()}
        >
          发布
        </Button>
      </div>
    </Card>
  )
}

export default PostComposer
