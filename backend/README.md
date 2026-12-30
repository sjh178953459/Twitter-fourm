# FORUM Backend

## 本地启动

```powershell
cd backend
uv sync
uv run alembic upgrade head
uv run uvicorn app.main:app --reload
```

## 图片上传与清理

- 单张图片最大 5MB，HTTP 上传接口为 `POST /media/images`
- 头像和个人主页背景图通过 `PATCH /users/me` 更新（字段为 `avatar_url` / `cover_url`，传 `null` 表示清除），只能引用自己上传的图片
- 静态图片会压缩成 WebP：原图最长边 1600px，缩略图最长边 960px
- 动图保留原始动画文件，只额外生成第一帧缩略图
- 文件保存在 `backend/uploads/images/<用户id>/`，通过 `/uploads/...` 访问
- 删除帖子、更换或清除头像 / 背景图时，会删除不再被任何帖子或用户资料引用的图片文件
- 清理没有被帖子或用户资料引用的孤立图片：

```powershell
# 只查看结果
uv run python -m app.scripts.cleanup_images --dry-run

# 删除超过 24 小时且没有被任何帖子或用户资料引用的图片
uv run python -m app.scripts.cleanup_images

# 自定义保留时间（小时）
uv run python -m app.scripts.cleanup_images --min-age-hours 1
```

可以把清理命令加入系统任务计划或 cron 定时执行。`uploads/` 目录已经被 git 忽略。
