from datetime import datetime, time
from sqlalchemy import String, Boolean, DateTime, ForeignKey, Time
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base


class ReminderPreference(Base):
    __tablename__ = "reminder_preferences"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    reminder_time: Mapped[time] = mapped_column(Time, nullable=True)
    is_enabled: Mapped[bool] = mapped_column(Boolean, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False, unique=True)

    user = relationship("User", back_populates="reminder_preference")
