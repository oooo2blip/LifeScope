from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    color: str = Field(default="#3B82F6", pattern=r"^#[0-9A-Fa-f]{6}$")
    type: str = Field(..., pattern=r"^(学习|工作|运动|心情|自定义)$")


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=50)
    color: Optional[str] = Field(None, pattern=r"^#[0-9A-Fa-f]{6}$")
    type: Optional[str] = Field(None, pattern=r"^(学习|工作|运动|心情|自定义)$")


class CategoryResponse(CategoryBase):
    id: int
    is_default: bool
    created_at: datetime
    user_id: int

    class Config:
        from_attributes = True
