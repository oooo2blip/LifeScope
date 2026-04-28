from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta, date
from enum import Enum
from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_, func
from sqlalchemy.orm import joinedload

from app.database import get_db
from app.models.user import User
from app.models.record import Record
from app.models.category import Category
from app.schemas.insight import (
    InsightResponse,
    Insight,
    InsightType,
    TrendDirection,
    TrendInsight,
    PeriodicityInsight,
    AnomalyInsight,
)
from app.utils.dependencies import get_current_user


router = APIRouter(prefix="/insights", tags=["数据洞察"])


def get_week_dates(weeks_ago: int = 0) -> tuple[date, date]:
    today = date.today()
    start_of_week = today - timedelta(days=today.weekday())
    if weeks_ago > 0:
        start_of_week = start_of_week - timedelta(days=weeks_ago * 7)
    end_of_week = start_of_week + timedelta(days=6)
    return start_of_week, end_of_week


def get_day_of_week_name(day_index: int) -> str:
    days = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"]
    return days[day_index]


async def get_category_type_records(
    db: AsyncSession,
    user_id: int,
    category_type: str,
    start_date: date,
    end_date: date,
) -> List[Record]:
    query = select(Record).options(joinedload(Record.category)).where(
        and_(
            Record.user_id == user_id,
            Record.timestamp >= datetime.combine(start_date, datetime.min.time()),
            Record.timestamp <= datetime.combine(end_date, datetime.max.time()),
            Category.type == category_type,
            Record.category_id == Category.id,
        )
    )
    result = await db.execute(query)
    return list(result.scalars().unique().all())


async def analyze_trend(
    db: AsyncSession,
    user_id: int,
    category_type: str,
) -> Optional[TrendInsight]:
    this_week_start, this_week_end = get_week_dates(0)
    last_week_start, last_week_end = get_week_dates(1)

    this_week_records = await get_category_type_records(
        db, user_id, category_type, this_week_start, this_week_end
    )
    last_week_records = await get_category_type_records(
        db, user_id, category_type, last_week_start, last_week_end
    )

    this_week_value = sum(r.value for r in this_week_records)
    last_week_value = sum(r.value for r in last_week_records)

    if last_week_value == 0:
        if this_week_value > 0:
            change_percentage = 100.0
        else:
            return None
    else:
        change_percentage = ((this_week_value - last_week_value) / last_week_value) * 100

    if change_percentage > 10:
        direction = TrendDirection.UP
    elif change_percentage < -10:
        direction = TrendDirection.DOWN
    else:
        direction = TrendDirection.STABLE

    return TrendInsight(
        category_type=category_type,
        direction=direction,
        change_percentage=change_percentage,
        current_value=this_week_value,
        previous_value=last_week_value,
    )


async def analyze_periodicity(
    db: AsyncSession,
    user_id: int,
    category_type: str,
) -> PeriodicityInsight:
    end_date = date.today()
    start_date = end_date - timedelta(days=90)

    records = await get_category_type_records(db, user_id, category_type, start_date, end_date)

    day_distribution: Dict[int, float] = {i: 0 for i in range(7)}

    for record in records:
        day_of_week = record.timestamp.weekday()
        day_distribution[day_of_week] += record.value

    total_value = sum(day_distribution.values())
    if total_value == 0:
        return PeriodicityInsight(
            category_type=category_type,
            has_pattern=False,
            active_days=[],
        )

    avg_per_day = total_value / 7
    active_days_indices = [
        day_idx for day_idx, value in day_distribution.items()
        if value > avg_per_day * 1.5
    ]

    active_days = [get_day_of_week_name(day_idx) for day_idx in active_days_indices]

    has_pattern = len(active_days) > 0 and len(active_days) <= 3

    pattern_description = None
    if has_pattern:
        if len(active_days) == 1:
            pattern_description = f"主要集中在{active_days[0]}"
        elif len(active_days) == 2:
            pattern_description = f"主要集中在{active_days[0]}和{active_days[1]}"
        else:
            pattern_description = f"主要集中在{', '.join(active_days[:-1])}和{active_days[-1]}"

    return PeriodicityInsight(
        category_type=category_type,
        has_pattern=has_pattern,
        pattern_description=pattern_description,
        active_days=active_days,
    )


async def detect_anomalies(
    db: AsyncSession,
    user_id: int,
    category_type: str,
) -> List[AnomalyInsight]:
    end_date = date.today()
    start_date = end_date - timedelta(days=30)

    records = await get_category_type_records(db, user_id, category_type, start_date, end_date)

    if len(records) < 5:
        return []

    values = [r.value for r in records]
    avg_value = sum(values) / len(values)
    std_dev = (sum((v - avg_value) ** 2 for v in values) / len(values)) ** 0.5

    anomalies: List[AnomalyInsight] = []
    threshold = avg_value + 2 * std_dev
    low_threshold = avg_value - 2 * std_dev

    for record in records:
        deviation_percentage = ((record.value - avg_value) / avg_value) * 100 if avg_value > 0 else 0

        if record.value > threshold:
            anomalies.append(AnomalyInsight(
                category_type=category_type,
                anomaly_type="暴涨",
                value=record.value,
                expected_value=avg_value,
                deviation_percentage=deviation_percentage,
                timestamp=record.timestamp,
            ))
        elif record.value < low_threshold and record.value > 0:
            anomalies.append(AnomalyInsight(
                category_type=category_type,
                anomaly_type="暴跌",
                value=record.value,
                expected_value=avg_value,
                deviation_percentage=abs(deviation_percentage),
                timestamp=record.timestamp,
            ))

    return anomalies


@router.get("/analyze", response_model=InsightResponse)
async def analyze_insights(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    insights: List[Insight] = []
    category_types = ["学习", "工作", "运动"]
    insight_counter = 0

    for category_type in category_types:
        trend_insight = await analyze_trend(db, current_user.id, category_type)
        if trend_insight and trend_insight.direction != TrendDirection.STABLE:
            insight_counter += 1
            if trend_insight.direction == TrendDirection.UP:
                insights.append(Insight(
                    id=f"trend-up-{insight_counter}",
                    title=f"{category_type}时间上升",
                    description=f"你本周的{category_type}时间比上周上升了 {trend_insight.change_percentage:.0f}%，从 {trend_insight.previous_value:.1f} 增加到 {trend_insight.current_value:.1f}。",
                    type=InsightType.POSITIVE,
                    icon="trending-up",
                    trend_data=trend_insight,
                ))
            else:
                insights.append(Insight(
                    id=f"trend-down-{insight_counter}",
                    title=f"{category_type}时间下降",
                    description=f"你本周的{category_type}时间比上周下降了 {abs(trend_insight.change_percentage):.0f}%，从 {trend_insight.previous_value:.1f} 减少到 {trend_insight.current_value:.1f}。",
                    type=InsightType.WARNING,
                    icon="trending-up",
                    trend_data=trend_insight,
                ))

        periodicity_insight = await analyze_periodicity(db, current_user.id, category_type)
        if periodicity_insight.has_pattern and periodicity_insight.pattern_description:
            insight_counter += 1
            insights.append(Insight(
                id=f"periodicity-{insight_counter}",
                title=f"{category_type}周期规律",
                description=f"你的{category_type}{periodicity_insight.pattern_description}。",
                type=InsightType.NEUTRAL,
                icon="calendar",
                periodicity_data=periodicity_insight,
            ))

        anomalies = await detect_anomalies(db, current_user.id, category_type)
        for anomaly in anomalies:
            insight_counter += 1
            insights.append(Insight(
                id=f"anomaly-{insight_counter}",
                title=f"{category_type}{anomaly.anomaly_type}提醒",
                description=f"在 {anomaly.timestamp.strftime('%Y年%m月%d日')}，你的{category_type}数据出现{anomaly.anomaly_type}，值为 {anomaly.value:.1f}，偏离平均值 {anomaly.deviation_percentage:.0f}%。",
                type=InsightType.WARNING,
                icon="alert-circle",
                anomaly_data=anomaly,
            ))

    query = select(Record).options(joinedload(Record.category)).where(
        Record.user_id == current_user.id
    ).order_by(Record.timestamp.desc()).limit(100)
    result = await db.execute(query)
    recent_records = list(result.scalars().unique().all())

    if not recent_records:
        insights.append(Insight(
            id="empty-records",
            title="开始记录",
            description="添加你的第一条记录，开始追踪你的生活数据吧！",
            type=InsightType.NEUTRAL,
            icon="sparkles",
        ))
    else:
        today = date.today()
        today_records = [
            r for r in recent_records
            if r.timestamp.date() == today
        ]
        if not today_records:
            insights.append(Insight(
                id="no-today-record",
                title="今日提醒",
                description="今天还没有记录任何数据，去添加一条吧！",
                type=InsightType.WARNING,
                icon="alert-circle",
            ))

    summary_parts = []
    for category_type in category_types:
        category_records = [
            r for r in recent_records
            if r.category.type == category_type
        ]
        if category_records:
            total_value = sum(r.value for r in category_records)
            summary_parts.append(f"{category_type}: {total_value:.1f}")

    summary = " | ".join(summary_parts) if summary_parts else "暂无数据"

    return InsightResponse(
        insights=insights,
        summary=summary,
        generated_at=datetime.now(),
    )


@router.get("/weekly-comparison", response_model=Dict[str, Any])
async def get_weekly_comparison(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    category_types = ["学习", "工作", "运动"]
    comparisons = []

    for category_type in category_types:
        this_week_start, this_week_end = get_week_dates(0)
        last_week_start, last_week_end = get_week_dates(1)

        this_week_records = await get_category_type_records(
            db, current_user.id, category_type, this_week_start, this_week_end
        )
        last_week_records = await get_category_type_records(
            db, current_user.id, category_type, last_week_start, last_week_end
        )

        this_week_value = sum(r.value for r in this_week_records)
        last_week_value = sum(r.value for r in last_week_records)

        if last_week_value > 0:
            change_percentage = ((this_week_value - last_week_value) / last_week_value) * 100
        else:
            change_percentage = 100.0 if this_week_value > 0 else 0.0

        if this_week_value > last_week_value:
            change_direction = "上升"
        elif this_week_value < last_week_value:
            change_direction = "下降"
        else:
            change_direction = "持平"

        comparisons.append({
            "category_type": category_type,
            "this_week_value": this_week_value,
            "last_week_value": last_week_value,
            "change_percentage": change_percentage,
            "change_direction": change_direction,
        })

    overall_increase = sum(1 for c in comparisons if c["change_direction"] == "上升")
    overall_decrease = sum(1 for c in comparisons if c["change_direction"] == "下降")

    if overall_increase > overall_decrease:
        overall_summary = "本周整体表现优于上周"
    elif overall_decrease > overall_increase:
        overall_summary = "本周整体表现不如上周"
    else:
        overall_summary = "本周表现与上周持平"

    return {
        "comparisons": comparisons,
        "overall_summary": overall_summary,
    }
