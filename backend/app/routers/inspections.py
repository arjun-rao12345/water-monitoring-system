from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional

from app.database import get_db
from app.models import InspectionRecord, WaterSource, User
from app.schemas import InspectionCreate, InspectionUpdate, InspectionResponse
from app.auth.security import require_roles
from app.utils.audit import log_action

# Inspections are an Operator feature: Admin + Operator only. Auditors are strictly read-only elsewhere.
router = APIRouter(prefix="/inspections", tags=["Inspections"])

operator_or_admin = require_roles("admin", "operator")

VALID_STATUSES = ["OPEN", "IN_PROGRESS", "RESOLVED"]


def _to_response(record: InspectionRecord, source_name: str) -> InspectionResponse:
    return InspectionResponse(
        id=record.id,
        source_id=record.source_id,
        source_name=source_name,
        author_username=record.author_username,
        title=record.title,
        notes=record.notes,
        status=record.status,
        created_at=record.created_at,
        updated_at=record.updated_at,
    )


@router.get("", response_model=List[InspectionResponse])
def list_inspections(
    source_id: Optional[int] = None,
    limit: int = Query(100, ge=1, le=500),
    current_user: User = Depends(operator_or_admin),
    db: Session = Depends(get_db),
):
    query = db.query(InspectionRecord, WaterSource.name.label("source_name")).join(
        WaterSource, InspectionRecord.source_id == WaterSource.id
    )
    if source_id:
        query = query.filter(InspectionRecord.source_id == source_id)

    items = query.order_by(InspectionRecord.created_at.desc()).limit(limit).all()
    return [_to_response(rec, name) for rec, name in items]


@router.post("", response_model=InspectionResponse, status_code=status.HTTP_201_CREATED)
def create_inspection(
    inspection_in: InspectionCreate,
    current_user: User = Depends(operator_or_admin),
    db: Session = Depends(get_db),
):
    source = db.query(WaterSource).filter(WaterSource.id == inspection_in.source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Water source not found")

    new_status = (inspection_in.status or "OPEN").upper()
    if new_status not in VALID_STATUSES:
        raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of {VALID_STATUSES}")

    record = InspectionRecord(
        source_id=inspection_in.source_id,
        author_username=current_user.username,
        title=inspection_in.title,
        notes=inspection_in.notes,
        status=new_status,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    log_action(db, current_user, "inspection.create", "inspection", record.id,
               f"Submitted inspection '{record.title}' on source '{source.name}'")
    return _to_response(record, source.name)


@router.put("/{inspection_id}", response_model=InspectionResponse)
def update_inspection(
    inspection_id: int,
    inspection_in: InspectionUpdate,
    current_user: User = Depends(operator_or_admin),
    db: Session = Depends(get_db),
):
    record = db.query(InspectionRecord).filter(InspectionRecord.id == inspection_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Inspection not found")

    update_data = inspection_in.dict(exclude_unset=True)
    if "status" in update_data and update_data["status"]:
        if update_data["status"].upper() not in VALID_STATUSES:
            raise HTTPException(status_code=400, detail=f"Invalid status. Must be one of {VALID_STATUSES}")
        update_data["status"] = update_data["status"].upper()

    for field, val in update_data.items():
        setattr(record, field, val)
    db.commit()
    db.refresh(record)

    source = db.query(WaterSource).filter(WaterSource.id == record.source_id).first()
    log_action(db, current_user, "inspection.update", "inspection", record.id,
               f"Updated inspection '{record.title}' (status: {record.status})")
    return _to_response(record, source.name if source else "Unknown")


@router.delete("/{inspection_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_inspection(
    inspection_id: int,
    current_user: User = Depends(operator_or_admin),
    db: Session = Depends(get_db),
):
    record = db.query(InspectionRecord).filter(InspectionRecord.id == inspection_id).first()
    if not record:
        raise HTTPException(status_code=404, detail="Inspection not found")

    title = record.title
    db.delete(record)
    db.commit()

    log_action(db, current_user, "inspection.delete", "inspection", inspection_id,
               f"Deleted inspection '{title}'")
    return None
