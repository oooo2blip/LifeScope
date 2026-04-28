from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_

from app.database import get_db
from app.models.user import User
from app.models.category import Category
from app.schemas.category import CategoryCreate, CategoryUpdate, CategoryResponse
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/categories", tags=["分类管理"])

DEFAULT_CATEGORIES = [
    {"name": "学习", "color": "#3B82F6", "type": "学习", "is_default": True},
    {"name": "工作", "color": "#10B981", "type": "工作", "is_default": True},
    {"name": "跑步", "color": "#F59E0B", "type": "运动", "is_default": True},
    {"name": "健身", "color": "#EF4444", "type": "运动", "is_default": True},
    {"name": "心情-好", "color": "#8B5CF6", "type": "心情", "is_default": True},
    {"name": "心情-一般", "color": "#6B7280", "type": "心情", "is_default": True},
    {"name": "心情-差", "color": "#DC2626", "type": "心情", "is_default": True},
]


async def ensure_default_categories(user_id: int, db: AsyncSession):
    result = await db.execute(
        select(Category).where(
            and_(Category.user_id == user_id, Category.is_default == True)
        )
    )
    existing = result.scalars().all()
    
    if not existing:
        for cat in DEFAULT_CATEGORIES:
            new_category = Category(
                name=cat["name"],
                color=cat["color"],
                type=cat["type"],
                is_default=True,
                user_id=user_id
            )
            db.add(new_category)
        await db.commit()


@router.get("/", response_model=List[CategoryResponse])
async def get_categories(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    await ensure_default_categories(current_user.id, db)
    
    result = await db.execute(
        select(Category).where(Category.user_id == current_user.id)
    )
    categories = result.scalars().all()
    return categories


@router.post("/", response_model=CategoryResponse, status_code=status.HTTP_201_CREATED)
async def create_category(
    category_data: CategoryCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    new_category = Category(
        name=category_data.name,
        color=category_data.color,
        type=category_data.type,
        is_default=False,
        user_id=current_user.id
    )
    
    db.add(new_category)
    await db.commit()
    await db.refresh(new_category)
    
    return new_category


@router.put("/{category_id}", response_model=CategoryResponse)
async def update_category(
    category_id: int,
    category_data: CategoryUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Category).where(
            and_(Category.id == category_id, Category.user_id == current_user.id)
        )
    )
    category = result.scalar_one_or_none()
    
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="分类不存在"
        )
    
    if category.is_default:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="默认分类不可修改"
        )
    
    update_data = category_data.model_dump(exclude_unset=True)
    for key, value in update_data.items():
        setattr(category, key, value)
    
    await db.commit()
    await db.refresh(category)
    
    return category


@router.delete("/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_category(
    category_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Category).where(
            and_(Category.id == category_id, Category.user_id == current_user.id)
        )
    )
    category = result.scalar_one_or_none()
    
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="分类不存在"
        )
    
    if category.is_default:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="默认分类不可删除"
        )
    
    await db.delete(category)
    await db.commit()
