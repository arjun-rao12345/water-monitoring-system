import io
import csv
from datetime import datetime, timedelta
from typing import Optional
from fastapi import APIRouter, Depends, Query, Response
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import WaterReading, WaterSource, Alert, User
from app.auth.security import get_current_user

# ReportLab for PDF generation
from reportlab.lib.pagesizes import letter
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable

router = APIRouter(prefix="/reports", tags=["Reports & Exports"])

@router.get("/csv")
def export_csv_report(
    source_id: Optional[int] = None,
    limit: int = Query(500, ge=10, le=5000),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(WaterReading, WaterSource.name.label("source_name"), WaterSource.code.label("source_code")).join(
        WaterSource, WaterReading.source_id == WaterSource.id
    )

    if source_id:
        query = query.filter(WaterReading.source_id == source_id)

    readings = query.order_by(WaterReading.timestamp.desc()).limit(limit).all()

    output = io.StringIO()
    writer = csv.writer(output)

    # Write Header
    writer.writerow([
        "Reading ID",
        "Timestamp (UTC)",
        "Source Name",
        "Source Code",
        "pH",
        "Turbidity (NTU)",
        "TDS (ppm)",
        "Temperature (°C)",
        "Dissolved Oxygen (mg/L)",
        "Conductivity (µS/cm)",
        "WQI Score",
        "WQI Status",
        "AI Anomaly Flag",
        "Anomaly Score",
        "Contamination Risk (%)",
        "Classified Signature",
        "Scenario Mode"
    ])

    for r, s_name, s_code in readings:
        writer.writerow([
            r.id,
            r.timestamp.strftime("%Y-%m-%d %H:%M:%S"),
            s_name,
            s_code,
            r.ph,
            r.turbidity_ntu,
            r.tds_ppm,
            r.temperature_c,
            r.dissolved_oxygen_mg_l,
            r.conductivity_us_cm,
            r.wqi,
            r.wqi_status,
            "YES" if r.is_anomaly else "NO",
            r.anomaly_score,
            r.contamination_risk,
            r.contamination_type,
            r.scenario
        ])

    output.seek(0)
    filename = f"water_quality_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.csv"
    return StreamingResponse(
        io.BytesIO(output.getvalue().encode("utf-8")),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )

@router.get("/pdf")
def export_pdf_report(
    source_id: Optional[int] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        rightMargin=36,
        leftMargin=36,
        topMargin=36,
        bottomMargin=36
    )

    styles = getSampleStyleSheet()
    title_style = ParagraphStyle(
        'DocTitle',
        parent=styles['Heading1'],
        fontName='Helvetica-Bold',
        fontSize=20,
        textColor=colors.HexColor('#0284c7'),
        spaceAfter=6
    )
    subtitle_style = ParagraphStyle(
        'DocSubtitle',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=10,
        textColor=colors.HexColor('#64748b'),
        spaceAfter=15
    )
    heading2_style = ParagraphStyle(
        'H2',
        parent=styles['Heading2'],
        fontName='Helvetica-Bold',
        fontSize=13,
        textColor=colors.HexColor('#0f172a'),
        spaceBefore=12,
        spaceAfter=6
    )
    body_style = ParagraphStyle(
        'Body',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        textColor=colors.HexColor('#334155'),
        leading=12
    )

    story = []

    # Title & Header
    story.append(Paragraph("AquaTrust Water Quality Audit & Assurance Report", title_style))
    story.append(Paragraph(f"Generated: {datetime.utcnow().strftime('%A, %B %d, %Y - %H:%M:%S UTC')} | AquaTrust Enterprise Platform", subtitle_style))
    story.append(HRFlowable(width="100%", thickness=1.5, color=colors.HexColor('#0284c7'), spaceAfter=15))

    # Summary Statistics
    total_sources = db.query(WaterSource).count()
    active_sources = db.query(WaterSource).filter(WaterSource.is_active == True).count()
    total_alerts = db.query(Alert).count()
    unresolved_alerts = db.query(Alert).filter(Alert.status != "RESOLVED").count()
    total_readings = db.query(WaterReading).count()

    recent_readings = db.query(WaterReading).order_by(WaterReading.timestamp.desc()).limit(100).all()
    avg_wqi = round(sum(r.wqi for r in recent_readings) / len(recent_readings), 1) if recent_readings else 85.0

    summary_data = [
        ["Metric", "Value", "Metric", "Value"],
        ["Total Monitored Sources", str(total_sources), "Active Monitored Sources", str(active_sources)],
        ["System Average WQI", f"{avg_wqi} / 100", "Total Historical Readings", str(total_readings)],
        ["Unresolved Alerts", str(unresolved_alerts), "Total Logged Alerts", str(total_alerts)],
    ]
    summary_table = Table(summary_data, colWidths=[130, 140, 130, 140])
    summary_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#f0f9ff')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.HexColor('#0369a1')),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 9),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f8fafc')]),
        ('PADDING', (0, 0), (-1, -1), 6),
    ]))
    story.append(Paragraph("1. Executive Summary & Fleet Status", heading2_style))
    story.append(summary_table)
    story.append(Spacer(1, 15))

    # Water Quality Standards Compliance Matrix
    story.append(Paragraph("2. Water Quality Parameter Regulatory Standards", heading2_style))
    standards_data = [
        ["Parameter", "WHO/EPA Safe Limit", "Units", "Typical Reading", "Health & Environmental Significance"],
        ["pH", "6.5 - 8.5", "pH units", "7.2", "Acidity or alkalinity; corrosive to infrastructure & organs"],
        ["Turbidity", "< 5.0 (Ideal < 1.0)", "NTU", "1.4", "Suspended colloidal particles, shielding pathogens"],
        ["Total Dissolved Solids", "< 500 (Max 1000)", "ppm", "260.0", "Inorganic salts and heavy mineral concentrations"],
        ["Dissolved Oxygen", ">= 5.0 (Optimal > 7.0)", "mg/L", "7.6", "Essential for aquatic life; depleted by microbial sewage"],
        ["Conductivity", "< 800", "µS/cm", "340.0", "Indicator of ionic discharge and industrial salts"],
        ["Temperature", "15.0 - 28.0", "°C", "21.5", "Influences chemical reaction rates and dissolved gas solubility"]
    ]
    standards_table = Table(standards_data, colWidths=[100, 105, 50, 75, 210])
    standards_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#0284c7')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f8fafc')]),
        ('PADDING', (0, 0), (-1, -1), 4),
    ]))
    story.append(standards_table)
    story.append(Spacer(1, 15))

    # Sources & Current State
    story.append(Paragraph("3. Water Sources Status & Simulation Profile", heading2_style))
    sources = db.query(WaterSource).all()
    source_rows = [["ID", "Name", "Code", "Type", "Status", "Sim Scenario", "Capacity (L)"]]
    for s in sources:
        source_rows.append([
            str(s.id),
            s.name[:20],
            s.code,
            s.source_type.replace("_", " ").title(),
            s.status.upper(),
            s.simulation_mode.replace("_", " ").title() if s.simulation_mode else "Normal",
            f"{int(s.capacity_liters):,}" if s.capacity_liters else "N/A"
        ])
    sources_table = Table(source_rows, colWidths=[25, 120, 75, 100, 70, 90, 60])
    sources_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#334155')),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.HexColor('#f8fafc')]),
        ('PADDING', (0, 0), (-1, -1), 4),
    ]))
    story.append(sources_table)
    story.append(Spacer(1, 15))

    # Recent Alerts & Incident Log
    story.append(Paragraph("4. Recent Incident Log & Anomaly Alerts", heading2_style))
    recent_alerts = db.query(Alert).order_by(Alert.timestamp.desc()).limit(10).all()
    if recent_alerts:
        alert_rows = [["Time (UTC)", "Severity", "Parameter", "Trigger Value", "Message", "Status"]]
        for a in recent_alerts:
            alert_rows.append([
                a.timestamp.strftime("%H:%M:%S"),
                a.severity,
                a.parameter[:14],
                f"{a.value:.2f}" if a.value is not None else "N/A",
                (a.message[:45] + "...") if len(a.message) > 45 else a.message,
                a.status
            ])
        alerts_table = Table(alert_rows, colWidths=[65, 55, 75, 60, 215, 70])
        alerts_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#e2e8f0')),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, -1), 7.5),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#cbd5e1')),
            ('PADDING', (0, 0), (-1, -1), 4),
        ]))
        story.append(alerts_table)
    else:
        story.append(Paragraph("No active alerts or contamination incidents recorded.", body_style))

    doc.build(story)
    buffer.seek(0)
    filename = f"water_system_audit_report_{datetime.utcnow().strftime('%Y%m%d_%H%M%S')}.pdf"
    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
