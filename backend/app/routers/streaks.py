from typing import List, Optional, Dict, Any
from datetime import datetime, date, timedelta
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func, distinct
from sqlalchemy.orm import joinedload

from app.database import get_db
from app.models.user import User
from app.models.record import Record
from app.models.category import Category
from app.schemas.insight import StreakInfo, StreakResponse
from app.utils.dependencies import get_current_user


router = APIRouter(prefix="/streaks", tags=["打卡与连续性"])


async def get_active_dates(
    db: AsyncSession,
    user_id: int,
    category_type: Optional[str] = None,
) -> List[date]:
    query = select(
        func.date(Record.timestamp).label("record_date")
    ).distinct().where(
        Record.user_id == user_id
    )

    if category_type:
        query = query.join(Category).where(Category.type == category_type)

    query = query.order_by(func.date(Record.timestamp).desc())

    result = await db.execute(query)
    dates = [row.record_date for row in result.all()]

    return dates


def calculate_streak(dates: List[date], today: date) -> StreakInfo:
    if not dates:
        return StreakInfo(
            current_streak=0,
            longest_streak=0,
            last_record_date=None,
            is_broken=True,
        )

    sorted_dates = sorted(dates, reverse=True)

    current_streak = 0
    check_date = today

    for record_date in sorted_dates:
        if record_date == check_date:
            current_streak += 1
            check_date = check_date - timedelta(days=1)
        elif record_date == check_date - timedelta(days=1):
            check_date = check_date - timedelta(days=1)
            current_streak += 1
            check_date = check_date - timedelta(days=1)
        elif record_date < check_date - timedelta(days=1):
            break

    longest_streak = 0
    temp_streak = 1

    sorted_asc = sorted(dates)
    for i in range(1, len(sorted_asc)):
        if sorted_asc[i] - sorted_asc[i-1] == timedelta(days=1):
            temp_streak += 1
        else:
            if temp_streak > longest_streak:
                longest_streak = temp_streak
            temp_streak = 1

    if temp_streak > longest_streak:
        longest_streak = temp_streak

    is_broken = current_streak == 0

    return StreakInfo(
        current_streak=current_streak,
        longest_streak=longest_streak,
        last_record_date=sorted_dates[0] if sorted_dates else None,
        is_broken=is_broken,
    )


@router.get("/", response_model=StreakResponse)
async def get_streaks(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()
    category_types = ["学习", "工作", "运动"]

    streaks: Dict[str, StreakInfo] = {}

    for category_type in category_types:
        dates = await get_active_dates(db, current_user.id, category_type)
        streak = calculate_streak(dates, today)
        streaks[category_type] = streak

    all_dates = await get_active_dates(db, current_user.id)
    overall_streak = calculate_streak(all_dates, today)

    return StreakResponse(
        streaks=streaks,
        overall_streak=overall_streak,
    )


@router.get("/check-today", response_model=Dict[str, Any])
async def check_today_checkin(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    today = date.today()
    category_types = ["学习", "工作", "运动"]

    checkin_status: Dict[str, bool] = {}

    for category_type in category_types:
        query = select(Record).join(Category).where(
            and_(
                Record.user_id == current_user.id,
                Category.type == category_type,
                func.date(Record.timestamp) == today,
            )
        )
        result = await db.execute(query)
        records = list(result.scalars().all())
        checkin_status[category_type] = len(records) > 0

    all_query = select(Record).where(
        and_(
            Record.user_id == current_user.id,
            func.date(Record.timestamp) == today,
        )
    )
    all_result = await db.execute(all_query)
    all_records = list(all_result.scalars().all())

    return {
        "today": today,
        "checkin_status": checkin_status,
        "has_checked_in_today": len(all_records) > 0,
        "today_record_count": len(all_records),
    }


@router.get("/calendar", response_model=Dict[str, Any])
async def get_streak_calendar(
    year: int = Query(..., description="年份"),
    month: int = Query(..., description="月份"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if month < 1 or month > 12:
        return {"error": "无效的月份"}

    start_date = date(year, month, 1)
    if month == 12:
        end_date = date(year + 1, 1, 1) - timedelta(days=1)
    else:
        end_date = date(year, month + 1, 1) - timedelta(days=1)

    query = select(
        func.date(Record.timestamp).label("record_date"),
        func.count(Record.id).label("record_count"),
    ).where(
        and_(
            Record.user_id == current_user.id,
            func.date(Record.timestamp) >= start_date,
            func.date(Record.timestamp) <= end_date,
        )
    ).group_by(
        func.date(Record.timestamp)
    ).order_by(
        func.date(Record.timestamp)
    )

    result = await db.execute(query)
    records = result.all()

    calendar_data: Dict[str, Dict[str, Any]] = {}

    current_date = start_date
    while current_date <= end_date:
        date_str = current_date.strftime("%Y-%m-%d")
        calendar_data[date_str] = {
            "date": current_date,
            "has_record": False,
            "record_count": 0,
            "day_of_week": current_date.weekday(),
        }
        current_date += timedelta(days=1)

    for row in records:
        date_str = row.record_date.strftime("%Y-%m-%d")
        if date_str in calendar_data:
            calendar_data[date_str]["has_record"] = True
            calendar_data[date_str]["record_count"] = row.record_count

    return {
        "year": year,
        "month": month,
        "calendar": calendar_data,
    }
