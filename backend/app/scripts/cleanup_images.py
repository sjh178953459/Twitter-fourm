"""清理没有帖子或用户资料引用的孤立图片。

用法：
    uv run python -m app.scripts.cleanup_images
    uv run python -m app.scripts.cleanup_images --dry-run
    uv run python -m app.scripts.cleanup_images --min-age-hours 1
"""

import argparse

from app.core.database import SessionLocal
from app.services.image_storage import cleanup_orphan_images


def main() -> None:
    parser = argparse.ArgumentParser(
        description="清理超过指定时间仍未被帖子或用户资料引用的上传图片",
    )
    parser.add_argument(
        "--min-age-hours",
        type=float,
        default=24.0,
        help="未引用文件至少保留多少小时后才删除，默认 24 小时",
    )
    parser.add_argument(
        "--dry-run",
        action="store_true",
        help="只统计将被删除的文件，不真正删除",
    )
    args = parser.parse_args()

    with SessionLocal() as db:
        result = cleanup_orphan_images(
            db,
            min_age_hours=args.min_age_hours,
            dry_run=args.dry_run,
        )

    if result.dry_run:
        print(
            f"[dry-run] 扫描 {result.scanned_files} 个文件，"
            f"其中 {result.referenced_files} 个仍被引用，"
            f"{result.recent_files} 个是最近文件，"
            f"将删除 {result.candidate_files} 个孤立文件"
        )
    else:
        print(
            f"扫描 {result.scanned_files} 个文件，"
            f"删除 {result.deleted_files} 个孤立文件，"
            f"释放 {result.freed_bytes} 字节；"
            f"{result.referenced_files} 个仍被引用，"
            f"{result.recent_files} 个是最近文件"
        )


if __name__ == "__main__":
    main()
