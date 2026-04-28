from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, and_, or_
from sqlalchemy.orm import joinedload

from app.database import get_db
from app.models.user import User
from app.models.record import Record
from app.models.category import Category
from app.schemas.record import RecordCreate, RecordUpdate, RecordResponse, RecordFilter
from app.utils.dependencies import get_current_user

router = APIRouter(prefix="/records", tags=["记录管理"])


@router.get("/", response_model=List[RecordResponse])
async def get_records(
    start_date: Optional[datetime] = Query(None, description="开始时间"),
    end_date: Optional[datetime] = Query(None, description="结束时间"),
    category_id: Optional[int] = Query(None, description="分类ID"),
    category_type: Optional[str] = Query(None, description="分类类型"),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    query = select(Record).options(joinedload(Record.category)).where(
        Record.user_id == current_user.id
    )
    
    if start_date:
        query = query.where(Record.timestamp >= start_date)
    if end_date:
        query = query.where(Record.timestamp <= end_date)
    if category_id:
        query = query.where(Record.category_id == category_id)
    if category_type:
        query = query.join(Category).where(Category.type == category_type)
    
    query = query.order_by(Record.timestamp.desc())
    
    result = await db.execute(query)
    records = result.scalars().unique().all()
    
    return records


@router.get("/{record_id}", response_model=RecordResponse)
async def get_record(
    record_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Record).options(joinedload(Record.category)).where(
            and_(Record.id == record_id, Record.user_id == current_user.id)
        )
    )
    record = result.scalar_one_or_none()
    
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="记录不存在"
        )
    
    return record


@router.post("/", response_model=RecordResponse, status_code=status.HTTP_201_CREATED)
async def create_record(
    record_data: RecordCreate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    category_result = await db.execute(
        select(Category).where(
            and_(Category.id == record_data.category_id, Category.user_id == current_user.id)
        )
    )
    category = category_result.scalar_one_or_none()
    
    if not category:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="分类不存在"
        )
    
    new_record = Record(
        value=record_data.value,
        timestamp=record_data.timestamp,
        note=record_data.note,
        category_id=record_data.category_id,
        user_id=current_user.id
    )
    
    db.add(new_record)
    await db.commit()
    await db.refresh(new_record)
    
    result = await db.execute(
        select(Record).options(joinedload(Record.category)).where(Record.id == new_record.id)
    )
    record = result.scalar_one()
    
    return record


@router.put("/{record_id}", response_model=RecordResponse)
async def update_record(
    record_id: int,
    record_data: RecordUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Record).options(joinedload(Record.category)).where(
            and_(Record.id == record_id, Record.user_id == current_user.id)
        )
    )
    record = result.scalar_one_or_none()
    
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="记录不存在"
        )
    
    update_data = record_data.model_dump(exclude_unset=True)
    
    if "category_id" in update_data:
        category_result = await db.execute(
            select(Category).where(
                and_(Category.id == update_data["category_id"], Category.user_id == current_user.id)
            )
        )
        category = category_result.scalar_one_or_none()
        
        if not category:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="分类不存在"
            )
    
    for key, value in update_data.items():
        setattr(record, key, value)
    
    await db.commit()
    await db.refresh(record)
    
    return record


@router.delete("/{record_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_record(
    record_id: int,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db)
):
    result = await db.execute(
        select(Record).where(
            and_(Record.id == record_id, Record.user_id == current_user.id)
        )
    )
    record = result.scalar_one_or_none()
    
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="记录不存在"
        )
    
    await db.delete(record)
    await db.commit()
