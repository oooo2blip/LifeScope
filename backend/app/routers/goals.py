from typing import List, Optional, Dict, Any
from datetime import datetime, date, timedelta
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, func
from sqlalchemy.orm import joinedload

from app.database import get_db
from app.models.user import User
from app.models.record import Record
from app.models.category import Category
from app.models.goal import Goal, GoalType, GoalPeriod, GoalStatus
from app.schemas.insight import (
    GoalCreate,
    GoalUpdate,
    GoalResponse,
    GoalProgress,
)
from app.utils.dependencies import get_current_user


router = APIRouter(prefix="/goals", tags=["目标管理"])


async def calculate_goal_progress(
    db: AsyncSession,
    goal: Goal,
    user_id: int,
) -> GoalProgress:
    if goal.period == GoalPeriod.DAILY:
        start_date = goal.start_date
        end_date = goal.end_date
        query = select(
            func.sum(Record.value).label("total_value")
        ).select_from(Record).join(
            Category, Record.category_id == Category.id
        ).where(
            and_(
                Record.user_id == user_id,
                Category.type == goal.type,
                Record.timestamp >= datetime.combine(start_date, datetime.min.time()),
                Record.timestamp <= datetime.combine(end_date, datetime.max.time()),
            )
        )
    else:
        start_date = goal.start_date
        end_date = goal.end_date
        query = select(
            func.sum(Record.value).label("total_value")
        ).select_from(Record).join(
            Category, Record.category_id == Category.id
        ).where(
            and_(
                Record.user_id == user_id,
                Category.type == goal.type,
                Record.timestamp >= datetime.combine(start_date, datetime.min.time()),
                Record.timestamp <= datetime.combine(end_date, datetime.max.time()),
            )
        )

    result = await db.execute(query)
    total_value = result.scalar_one_or_none() or 0.0

    progress_percentage = (total_value / goal.target_value) * 100 if goal.target_value > 0 else 0

    is_completed = total_value >= goal.target_value
    is_exceeded = total_value > goal.target_value

    return GoalProgress(
        goal_id=goal.id,
        current_value=total_value,
        target_value=goal.target_value,
        progress_percentage=min(progress_percentage, 100.0) if is_completed else progress_percentage,
        is_completed=is_completed,
        is_exceeded=is_exceeded,
    )


async def update_goal_status(
    db: AsyncSession,
    goal: Goal,
    user_id: int,
) -> Goal:
    today = date.today()
    progress = await calculate_goal_progress(db, goal, user_id)

    if goal.end_date < today:
        if progress.is_completed:
            goal.status = GoalStatus.COMPLETED
        else:
            goal.status = GoalStatus.FAILED
    else:
        if progress.is_completed:
            goal.status = GoalStatus.COMPLETED
        else:
            goal.status = GoalStatus.ACTIVE

    goal.current_value = progress.current_value
    await db.commit()
    await db.refresh(goal)

    return goal


@router.get("/", response_model=List[GoalResponse])
async def get_goals(
    status: Optional[GoalStatus] = Query(None, description="目标状态筛选"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    query = select(Goal).where(Goal.user_id == current_user.id)

    if status:
        query = query.where(Goal.status == status)

    query = query.order_by(Goal.created_at.desc())

    result = await db.execute(query)
    goals = list(result.scalars().all())

    response_goals = []
    for goal in goals:
        updated_goal = await update_goal_status(db, goal, current_user.id)
        progress = await calculate_goal_progress(db, updated_goal, current_user.id)

        goal_dict = {
            "id": updated_goal.id,
            "type": updated_goal.type,
            "target_value": updated_goal.target_value,
            "current_value": updated_goal.current_value,
            "period": updated_goal.period,
            "start_date": updated_goal.start_date,
            "end_date": updated_goal.end_date,
            "status": updated_goal.status,
            "created_at": updated_goal.created_at,
            "updated_at": updated_goal.updated_at,
            "progress_percentage": progress.progress_percentage,
        }
        response_goals.append(goal_dict)

    return response_goals


@router.get("/{goal_id}", response_model=GoalResponse)
async def get_goal(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Goal).where(
            and_(Goal.id == goal_id, Goal.user_id == current_user.id)
        )
    )
    goal = result.scalar_one_or_none()

    if not goal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="目标不存在"
        )

    updated_goal = await update_goal_status(db, goal, current_user.id)
    progress = await calculate_goal_progress(db, updated_goal, current_user.id)

    return {
        "id": updated_goal.id,
        "type": updated_goal.type,
        "target_value": updated_goal.target_value,
        "current_value": updated_goal.current_value,
        "period": updated_goal.period,
        "start_date": updated_goal.start_date,
        "end_date": updated_goal.end_date,
        "status": updated_goal.status,
        "created_at": updated_goal.created_at,
        "updated_at": updated_goal.updated_at,
        "progress_percentage": progress.progress_percentage,
    }


@router.post("/", response_model=GoalResponse, status_code=status.HTTP_201_CREATED)
async def create_goal(
    goal_data: GoalCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if goal_data.start_date > goal_data.end_date:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="开始日期不能晚于结束日期"
        )

    new_goal = Goal(
        type=goal_data.type,
        target_value=goal_data.target_value,
        current_value=0.0,
        period=goal_data.period,
        start_date=goal_data.start_date,
        end_date=goal_data.end_date,
        status=GoalStatus.ACTIVE,
        user_id=current_user.id,
    )

    db.add(new_goal)
    await db.commit()
    await db.refresh(new_goal)

    progress = await calculate_goal_progress(db, new_goal, current_user.id)

    return {
        "id": new_goal.id,
        "type": new_goal.type,
        "target_value": new_goal.target_value,
        "current_value": new_goal.current_value,
        "period": new_goal.period,
        "start_date": new_goal.start_date,
        "end_date": new_goal.end_date,
        "status": new_goal.status,
        "created_at": new_goal.created_at,
        "updated_at": new_goal.updated_at,
        "progress_percentage": progress.progress_percentage,
    }


@router.put("/{goal_id}", response_model=GoalResponse)
async def update_goal(
    goal_id: int,
    goal_data: GoalUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Goal).where(
            and_(Goal.id == goal_id, Goal.user_id == current_user.id)
        )
    )
    goal = result.scalar_one_or_none()

    if not goal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="目标不存在"
        )

    update_data = goal_data.model_dump(exclude_unset=True)

    for key, value in update_data.items():
        setattr(goal, key, value)

    await db.commit()
    await db.refresh(goal)

    updated_goal = await update_goal_status(db, goal, current_user.id)
    progress = await calculate_goal_progress(db, updated_goal, current_user.id)

    return {
        "id": updated_goal.id,
        "type": updated_goal.type,
        "target_value": updated_goal.target_value,
        "current_value": updated_goal.current_value,
        "period": updated_goal.period,
        "start_date": updated_goal.start_date,
        "end_date": updated_goal.end_date,
        "status": updated_goal.status,
        "created_at": updated_goal.created_at,
        "updated_at": updated_goal.updated_at,
        "progress_percentage": progress.progress_percentage,
    }


@router.delete("/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_goal(
    goal_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Goal).where(
            and_(Goal.id == goal_id, Goal.user_id == current_user.id)
        )
    )
    goal = result.scalar_one_or_none()

    if not goal:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="目标不存在"
        )

    await db.delete(goal)
    await db.commit()


@router.get("/statistics/summary", response_model=Dict[str, Any])
async def get_goals_summary(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(Goal).where(Goal.user_id == current_user.id)
    )
    goals = list(result.scalars().all())

    active_goals = []
    completed_goals = []
    failed_goals = []

    for goal in goals:
        updated_goal = await update_goal_status(db, goal, current_user.id)
        if updated_goal.status == GoalStatus.ACTIVE:
            active_goals.append(updated_goal)
        elif updated_goal.status == GoalStatus.COMPLETED:
            completed_goals.append(updated_goal)
        else:
            failed_goals.append(updated_goal)

    total_goals = len(goals)
    completion_rate = (
        (len(completed_goals) / total_goals) * 100
        if total_goals > 0
        else 0
    )

    return {
        "total_goals": total_goals,
        "active_goals": len(active_goals),
        "completed_goals": len(completed_goals),
        "failed_goals": len(failed_goals),
        "completion_rate": completion_rate,
    }
