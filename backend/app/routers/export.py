from typing import List, Optional, Dict, Any
from datetime import datetime, date
from fastapi import APIRouter, Depends, Query, status
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_
from sqlalchemy.orm import joinedload
import csv
from io import StringIO

from app.database import get_db
from app.models.user import User
from app.models.record import Record
from app.models.category import Category
from app.utils.dependencies import get_current_user


router = APIRouter(prefix="/export", tags=["数据导出"])


async def get_all_records(
    db: AsyncSession,
    user_id: int,
    start_date: Optional[date] = None,
    end_date: Optional[date] = None,
) -> List[Record]:
    query = select(Record).options(joinedload(Record.category)).where(
        Record.user_id == user_id
    )

    if start_date:
        query = query.where(
            Record.timestamp >= datetime.combine(start_date, datetime.min.time())
        )
    if end_date:
        query = query.where(
            Record.timestamp <= datetime.combine(end_date, datetime.max.time())
        )

    query = query.order_by(Record.timestamp.desc())

    result = await db.execute(query)
    return list(result.scalars().unique().all())


async def get_all_categories(
    db: AsyncSession,
    user_id: int,
) -> List[Category]:
    query = select(Category).where(Category.user_id == user_id)
    result = await db.execute(query)
    return list(result.scalars().all())


@router.get("/csv")
async def export_csv(
    start_date: Optional[date] = Query(None, description="开始日期"),
    end_date: Optional[date] = Query(None, description="结束日期"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    records = await get_all_records(db, current_user.id, start_date, end_date)

    output = StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "ID",
        "时间",
        "分类名称",
        "分类类型",
        "数值",
        "备注",
        "创建时间",
        "更新时间",
    ])

    for record in records:
        writer.writerow([
            record.id,
            record.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
            record.category.name,
            record.category.type,
            record.value,
            record.note or "",
            record.created_at.strftime("%Y-%m-%d %H:%M:%S"),
            record.updated_at.strftime("%Y-%m-%d %H:%M:%S"),
        ])

    output.seek(0)

    filename = f"lifescope_records_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f"attachment; filename={filename}",
            "Content-Type": "text/csv; charset=utf-8",
        },
    )


@router.get("/json", response_model=Dict[str, Any])
async def export_json(
    start_date: Optional[date] = Query(None, description="开始日期"),
    end_date: Optional[date] = Query(None, description="结束日期"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    records = await get_all_records(db, current_user.id, start_date, end_date)
    categories = await get_all_categories(db, current_user.id)

    records_data = []
    for record in records:
        records_data.append({
            "id": record.id,
            "timestamp": record.timestamp.isoformat(),
            "value": record.value,
            "note": record.note,
            "category_id": record.category_id,
            "category": {
                "id": record.category.id,
                "name": record.category.name,
                "type": record.category.type,
                "color": record.category.color,
            },
            "created_at": record.created_at.isoformat(),
            "updated_at": record.updated_at.isoformat(),
        })

    categories_data = []
    for category in categories:
        categories_data.append({
            "id": category.id,
            "name": category.name,
            "type": category.type,
            "color": category.color,
            "is_default": category.is_default,
            "created_at": category.created_at.isoformat(),
        })

    return {
        "export_time": datetime.now().isoformat(),
        "user": {
            "id": current_user.id,
            "username": current_user.username,
            "email": current_user.email,
        },
        "categories": categories_data,
        "records": records_data,
        "summary": {
            "total_records": len(records_data),
            "total_categories": len(categories_data),
            "filter": {
                "start_date": start_date.isoformat() if start_date else None,
                "end_date": end_date.isoformat() if end_date else None,
            },
        },
    }


@router.get("/categories/csv")
async def export_categories_csv(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    categories = await get_all_categories(db, current_user.id)

    output = StringIO()
    writer = csv.writer(output)

    writer.writerow([
        "ID",
        "名称",
        "类型",
        "颜色",
        "是否默认",
        "创建时间",
    ])

    for category in categories:
        writer.writerow([
            category.id,
            category.name,
            category.type,
            category.color,
            "是" if category.is_default else "否",
            category.created_at.strftime("%Y-%m-%d %H:%M:%S"),
        ])

    output.seek(0)

    filename = f"lifescope_categories_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv"

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={
            "Content-Disposition": f"attachment; filename={filename}",
            "Content-Type": "text/csv; charset=utf-8",
        },
    )
