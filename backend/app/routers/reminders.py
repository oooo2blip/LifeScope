from typing import Optional
from datetime import datetime, time
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.database import get_db
from app.models.user import User
from app.models.reminder import ReminderPreference
from app.schemas.insight import (
    ReminderPreferenceCreate,
    ReminderPreferenceUpdate,
    ReminderPreferenceResponse,
)
from app.utils.dependencies import get_current_user


router = APIRouter(prefix="/reminders", tags=["提醒系统"])


@router.get("/preferences", response_model=ReminderPreferenceResponse)
async def get_reminder_preferences(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ReminderPreference).where(
            ReminderPreference.user_id == current_user.id
        )
    )
    preference = result.scalar_one_or_none()

    if not preference:
        default_preference = ReminderPreference(
            reminder_time=time(20, 0),
            is_enabled=False,
            user_id=current_user.id,
        )
        db.add(default_preference)
        await db.commit()
        await db.refresh(default_preference)
        return default_preference

    return preference


@router.post("/preferences", response_model=ReminderPreferenceResponse)
async def create_reminder_preferences(
    preference_data: ReminderPreferenceCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ReminderPreference).where(
            ReminderPreference.user_id == current_user.id
        )
    )
    existing_preference = result.scalar_one_or_none()

    if existing_preference:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="提醒偏好已存在，请使用 PUT 方法更新"
        )

    new_preference = ReminderPreference(
        reminder_time=preference_data.reminder_time,
        is_enabled=preference_data.is_enabled,
        user_id=current_user.id,
    )

    db.add(new_preference)
    await db.commit()
    await db.refresh(new_preference)

    return new_preference


@router.put("/preferences", response_model=ReminderPreferenceResponse)
async def update_reminder_preferences(
    preference_data: ReminderPreferenceUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ReminderPreference).where(
            ReminderPreference.user_id == current_user.id
        )
    )
    preference = result.scalar_one_or_none()

    if not preference:
        new_preference = ReminderPreference(
            reminder_time=preference_data.reminder_time or time(20, 0),
            is_enabled=preference_data.is_enabled if preference_data.is_enabled is not None else False,
            user_id=current_user.id,
        )
        db.add(new_preference)
        await db.commit()
        await db.refresh(new_preference)
        return new_preference

    update_data = preference_data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(preference, key, value)

    await db.commit()
    await db.refresh(preference)

    return preference


@router.delete("/preferences", status_code=status.HTTP_204_NO_CONTENT)
async def delete_reminder_preferences(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ReminderPreference).where(
            ReminderPreference.user_id == current_user.id
        )
    )
    preference = result.scalar_one_or_none()

    if preference:
        await db.delete(preference)
        await db.commit()


@router.get("/check", response_model=dict)
async def check_reminder(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(ReminderPreference).where(
            ReminderPreference.user_id == current_user.id
        )
    )
    preference = result.scalar_one_or_none()

    if not preference or not preference.is_enabled:
        return {
            "should_remind": False,
            "reason": "提醒功能未启用",
        }

    from app.models.record import Record
    from sqlalchemy import func

    today = datetime.now().date()

    record_query = select(Record).where(
        and_(
            Record.user_id == current_user.id,
            func.date(Record.timestamp) == today,
        )
    )
    record_result = await db.execute(record_query)
    today_records = list(record_result.scalars().all())

    has_record_today = len(today_records) > 0

    if has_record_today:
        return {
            "should_remind": False,
            "reason": "今天已记录数据",
        }

    now = datetime.now().time()

    if preference.reminder_time:
        should_remind = now >= preference.reminder_time
    else:
        should_remind = now >= time(20, 0)

    return {
        "should_remind": should_remind,
        "reminder_time": preference.reminder_time.isoformat() if preference.reminder_time else "20:00:00",
        "current_time": now.isoformat(),
        "reason": "需要提醒用户记录数据" if should_remind else "还未到提醒时间",
    }
