from pydantic import BaseModel, Field
from typing import Optional
from datetime import date, datetime, time
from enum import Enum


class GoalType(str, Enum):
    LEARNING = "学习"
    WORK = "工作"
    EXERCISE = "运动"


class GoalPeriod(str, Enum):
    DAILY = "每日"
    WEEKLY = "每周"


class GoalStatus(str, Enum):
    ACTIVE = "进行中"
    COMPLETED = "已完成"
    FAILED = "未完成"


class GoalBase(BaseModel):
    type: GoalType
    target_value: float = Field(..., gt=0)
    period: GoalPeriod
    start_date: date
    end_date: date


class GoalCreate(GoalBase):
    pass


class GoalUpdate(BaseModel):
    type: Optional[GoalType] = None
    target_value: Optional[float] = Field(None, gt=0)
    period: Optional[GoalPeriod] = None
    start_date: Optional[date] = None
    end_date: Optional[date] = None
    status: Optional[GoalStatus] = None


class GoalResponse(GoalBase):
    id: int
    current_value: float
    status: GoalStatus
    created_at: datetime
    updated_at: datetime
    progress_percentage: float

    class Config:
        from_attributes = True


class GoalProgress(BaseModel):
    goal_id: int
    current_value: float
    target_value: float
    progress_percentage: float
    is_completed: bool
    is_exceeded: bool


class ReminderPreferenceBase(BaseModel):
    reminder_time: Optional[time] = None
    is_enabled: bool = False


class ReminderPreferenceCreate(ReminderPreferenceBase):
    pass


class ReminderPreferenceUpdate(BaseModel):
    reminder_time: Optional[time] = None
    is_enabled: Optional[bool] = None


class ReminderPreferenceResponse(ReminderPreferenceBase):
    id: int
    user_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class InsightType(str, Enum):
    POSITIVE = "positive"
    NEUTRAL = "neutral"
    WARNING = "warning"


class TrendDirection(str, Enum):
    UP = "上升"
    DOWN = "下降"
    STABLE = "稳定"


class TrendInsight(BaseModel):
    category_type: str
    direction: TrendDirection
    change_percentage: float
    current_value: float
    previous_value: float


class PeriodicityInsight(BaseModel):
    category_type: str
    has_pattern: bool
    pattern_description: Optional[str] = None
    active_days: list[str]


class AnomalyInsight(BaseModel):
    category_type: str
    anomaly_type: str
    value: float
    expected_value: float
    deviation_percentage: float
    timestamp: datetime


class Insight(BaseModel):
    id: str
    title: str
    description: str
    type: InsightType
    icon: str
    trend_data: Optional[TrendInsight] = None
    periodicity_data: Optional[PeriodicityInsight] = None
    anomaly_data: Optional[AnomalyInsight] = None


class InsightResponse(BaseModel):
    insights: list[Insight]
    summary: str
    generated_at: datetime


class WeekComparison(BaseModel):
    category_type: str
    this_week_value: float
    last_week_value: float
    change_percentage: float
    change_direction: str


class WeekComparisonResponse(BaseModel):
    comparisons: list[WeekComparison]
    overall_summary: str


class StreakInfo(BaseModel):
    current_streak: int
    longest_streak: int
    last_record_date: Optional[date] = None
    is_broken: bool


class StreakResponse(BaseModel):
    streaks: dict[str, StreakInfo]
    overall_streak: StreakInfo
