from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class RecordBase(BaseModel):
    value: float = Field(..., gt=0)
    timestamp: datetime
    note: Optional[str] = None
    category_id: int


class RecordCreate(RecordBase):
    pass


class RecordUpdate(BaseModel):
    value: Optional[float] = Field(None, gt=0)
    timestamp: Optional[datetime] = None
    note: Optional[str] = None
    category_id: Optional[int] = None


class RecordCategory(BaseModel):
    id: int
    name: str
    color: str
    type: str

    class Config:
        from_attributes = True


class RecordResponse(RecordBase):
    id: int
    created_at: datetime
    updated_at: datetime
    category: RecordCategory

    class Config:
        from_attributes = True


class RecordFilter(BaseModel):
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    category_id: Optional[int] = None
    category_type: Optional[str] = None
