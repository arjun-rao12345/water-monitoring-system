from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.models import Alert, WaterSource, User
from app.schemas import AlertResponse, AlertStats, AlertUpdate
from app.auth.security import get_current_user, get_current_operator
from app.utils.audit import log_action

router = APIRouter(prefix="/alerts", tags=["Alerts"])

@router.get("", response_model=List[AlertResponse])
def list_alerts(
    source_id: Optional[int] = None,
    severity: Optional[str] = None,
    status_filter: Optional[str] = Query(None, alias="status"),
    limit: int = Query(50, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(Alert, WaterSource.name.label("source_name")).join(
        WaterSource, Alert.source_id == WaterSource.id
    )

    if source_id:
        query = query.filter(Alert.source_id == source_id)
    if severity:
        query = query.filter(Alert.severity == severity.upper())
    if status_filter:
        query = query.filter(Alert.status == status_filter.upper())

    items = query.order_by(Alert.timestamp.desc()).limit(limit).all()

    results = []
    for alert, source_name in items:
        results.append(AlertResponse(
            id=alert.id,
            source_id=alert.source_id,
            source_name=source_name,
            reading_id=alert.reading_id,
            timestamp=alert.timestamp,
            severity=alert.severity,
            parameter=alert.parameter,
            value=alert.value,
            threshold_min=alert.threshold_min,
            threshold_max=alert.threshold_max,
            message=alert.message,
            status=alert.status,
            resolved_by=alert.resolved_by,
            resolved_at=alert.resolved_at
        ))
    return results

@router.get("/stats", response_model=AlertStats)
def get_alert_stats(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    total = db.query(Alert).count()
    new_count = db.query(Alert).filter(Alert.status == "NEW").count()
    ack_count = db.query(Alert).filter(Alert.status == "ACKNOWLEDGED").count()
    resolved_count = db.query(Alert).filter(Alert.status == "RESOLVED").count()

    critical_count = db.query(Alert).filter(Alert.severity == "CRITICAL", Alert.status != "RESOLVED").count()
    high_count = db.query(Alert).filter(Alert.severity == "HIGH", Alert.status != "RESOLVED").count()
    medium_count = db.query(Alert).filter(Alert.severity == "MEDIUM", Alert.status != "RESOLVED").count()
    low_count = db.query(Alert).filter(Alert.severity == "LOW", Alert.status != "RESOLVED").count()

    return AlertStats(
        total=total,
        new_count=new_count,
        acknowledged_count=ack_count,
        resolved_count=resolved_count,
        critical_count=critical_count,
        high_count=high_count,
        medium_count=medium_count,
        low_count=low_count
    )

@router.put("/{alert_id}/acknowledge", response_model=AlertResponse)
def acknowledge_alert(
    alert_id: int,
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.status = "ACKNOWLEDGED"
    db.commit()
    db.refresh(alert)

    log_action(db, current_user, "alert.acknowledge", "alert", alert.id,
               f"Acknowledged {alert.severity} alert on source #{alert.source_id}")

    source = db.query(WaterSource).filter(WaterSource.id == alert.source_id).first()
    return AlertResponse(
        id=alert.id,
        source_id=alert.source_id,
        source_name=source.name if source else "Unknown",
        reading_id=alert.reading_id,
        timestamp=alert.timestamp,
        severity=alert.severity,
        parameter=alert.parameter,
        value=alert.value,
        threshold_min=alert.threshold_min,
        threshold_max=alert.threshold_max,
        message=alert.message,
        status=alert.status,
        resolved_by=alert.resolved_by,
        resolved_at=alert.resolved_at
    )

@router.put("/{alert_id}/resolve", response_model=AlertResponse)
def resolve_alert(
    alert_id: int,
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    alert = db.query(Alert).filter(Alert.id == alert_id).first()
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    alert.status = "RESOLVED"
    alert.resolved_by = current_user.username
    alert.resolved_at = datetime.utcnow()
    db.commit()
    db.refresh(alert)

    log_action(db, current_user, "alert.resolve", "alert", alert.id,
               f"Resolved {alert.severity} alert on source #{alert.source_id}")

    source = db.query(WaterSource).filter(WaterSource.id == alert.source_id).first()
    return AlertResponse(
        id=alert.id,
        source_id=alert.source_id,
        source_name=source.name if source else "Unknown",
        reading_id=alert.reading_id,
        timestamp=alert.timestamp,
        severity=alert.severity,
        parameter=alert.parameter,
        value=alert.value,
        threshold_min=alert.threshold_min,
        threshold_max=alert.threshold_max,
        message=alert.message,
        status=alert.status,
        resolved_by=alert.resolved_by,
        resolved_at=alert.resolved_at
    )

@router.post("/clear-all")
def resolve_all_alerts(
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    now = datetime.utcnow()
    unresolved = db.query(Alert).filter(Alert.status != "RESOLVED").all()
    count = len(unresolved)
    for a in unresolved:
        a.status = "RESOLVED"
        a.resolved_by = current_user.username
        a.resolved_at = now
    db.commit()

    log_action(db, current_user, "alert.clear_all", "alert", None,
               f"Resolved all open alerts ({count} records)")
    return {"status": "success", "resolved_count": count}
