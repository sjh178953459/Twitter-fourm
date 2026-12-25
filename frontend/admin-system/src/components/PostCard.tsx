import { DeleteOutlined } from '@ant-design/icons'
import { Avatar, Button, Card, Popconfirm, Typography } from 'antd'

import { useAppDispatch, useAppSelector } from '@/app/hooks'
import { deletePost } from '@/features/posts/postsSlice'
import type { Post } from '@/types'
import { formatTime } from '@/utils/formatTime'

interface PostCardProps {
  post: Post
}

function PostCard({ post }: PostCardProps) {
  const dispatch = useAppDispatch()
  const currentUser = useAppSelector((state) => state.auth.user)
  // 只有作者本人能看到删除按钮；后端也会再检查一次
  const isAuthor = currentUser?.id === post.author.id
  const displayName = post.author.display_name || post.author.username

  return (
    <Card size="small" style={{ marginBottom: 12 }}>
      <div style={{ display: 'flex', gap: 12 }}>
        <Avatar src={post.author.avatar_url ?? undefined}>
          {displayName.slice(0, 1)}
        </Avatar>

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
            }}
          >
            <div style={{ minWidth: 0 }}>
              <Typography.Text strong>{displayName}</Typography.Text>
              <Typography.Text type="secondary" style={{ marginLeft: 8 }}>
                @{post.author.username} · {formatTime(post.created_at)}
              </Typography.Text>
            </div>

            {isAuthor ? (
              <Popconfirm
                title="确定删除这条帖子吗？"
                okText="删除"
                cancelText="取消"
                onConfirm={() => dispatch(deletePost(post.id))}
              >
                <Button
                  type="text"
                  danger
                  size="small"
                  icon={<DeleteOutlined />}
                  aria-label="删除帖子"
                />
              </Popconfirm>
            ) : null}
          </div>

          <Typography.Paragraph
            style={{
              marginTop: 8,
              marginBottom: 0,
              whiteSpace: 'pre-wrap',
              overflowWrap: 'anywhere',
            }}
          >
            {post.content}
          </Typography.Paragraph>
        </div>
      </div>
    </Card>
  )
}

export default PostCard
