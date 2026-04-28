from datetime import datetime, date
from enum import Enum as PyEnum
from sqlalchemy import String, Float, DateTime, ForeignKey, Enum, Date
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class GoalType(str, PyEnum):
    LEARNING = "学习"
    WORK = "工作"
    EXERCISE = "运动"


class GoalPeriod(str, PyEnum):
    DAILY = "每日"
    WEEKLY = "每周"


class GoalStatus(str, PyEnum):
    ACTIVE = "进行中"
    COMPLETED = "已完成"
    FAILED = "未完成"


class Goal(Base):
    __tablename__ = "goals"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    type: Mapped[str] = mapped_column(Enum(GoalType), nullable=False)
    target_value: Mapped[float] = mapped_column(Float, nullable=False)
    current_value: Mapped[float] = mapped_column(Float, default=0.0)
    period: Mapped[str] = mapped_column(Enum(GoalPeriod), nullable=False)
    start_date: Mapped[date] = mapped_column(Date, nullable=False)
    end_date: Mapped[date] = mapped_column(Date, nullable=False)
    status: Mapped[str] = mapped_column(Enum(GoalStatus), default=GoalStatus.ACTIVE)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)

    user = relationship("User", back_populates="goals")
