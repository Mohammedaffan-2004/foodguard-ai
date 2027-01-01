from datetime import datetime, timezone
import csv
from io import BytesIO, StringIO
import uuid
from typing import Optional
from fastapi import APIRouter, File, Form, HTTPException, Query, Response, UploadFile
from PIL import Image, UnidentifiedImageError

from app.core.config import get_settings
from app.schemas.inspection import (
    AnalyticsSummary,
    DetectedFoodObject,
    InspectionListResponse,
    InspectionRecord,
    ModelInfo,
)
from app.services.food_detection_service import food_detection_service
from app.services.freshness_service import freshness_service
from app.services.inspection_repository import inspection_repository
from app.services.recommendation_service import recommendation_service
from app.services.report_service import report_service

router = APIRouter(tags=["FoodGuard AI"])

ALLOWED_IMAGE_TYPES = {"image/jpeg", "image/png", "image/webp", "image/jpg"}


@router.post("/inspections/scan", response_model=InspectionRecord)
async def scan_food_image(
    file: UploadFile = File(...),
    confidence_threshold: float = Form(default=0.30),
) -> InspectionRecord:
    settings = get_settings()
    if file.content_type and file.content_type.lower() not in ALLOWED_IMAGE_TYPES:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Please upload a JPG, PNG, or WEBP image.",
        )

    raw_bytes = await file.read()
    max_bytes = settings.max_upload_mb * 1024 * 1024
    if len(raw_bytes) > max_bytes:
        raise HTTPException(
            status_code=400,
            detail=f"Image exceeds maximum size of {settings.max_upload_mb} MB.",
        )

    try:
        image = Image.open(BytesIO(raw_bytes)).convert("RGB")
    except (UnidentifiedImageError, Exception) as exc:
        raise HTTPException(status_code=400, detail="Invalid or corrupted image file.") from exc

    inspection_id = f"FG-{uuid.uuid4().hex[:10].upper()}"
    ext = "png" if (file.filename or "").lower().endswith(".png") else "jpg"
    filename = f"{inspection_id}.{ext}"
    save_path = settings.upload_path / filename
    image.save(save_path, format="PNG" if ext == "png" else "JPEG", quality=92)
    image_url = f"/uploads/{filename}"

    # 1. Object Detection (YOLOv8n COCO produce classes)
    raw_detections, detection_mode = food_detection_service.detect_produce(
        image, conf_threshold=max(0.10, min(0.95, confidence_threshold))
    )

    detected_objects: list[DetectedFoodObject] = []
    if raw_detections:
        for det in raw_detections:
            f_status, f_conf, f_probs = freshness_service.classify(det.crop)
            detected_objects.append(
                DetectedFoodObject(
                    label=det.label,
                    confidence=det.confidence,
                    bbox=det.bbox,
                    freshness_status=f_status,
                    freshness_confidence=f_conf,
                    freshness_probabilities=f_probs,
                )
            )
        primary = detected_objects[0]
        food_category = primary.label
        freshness_status = primary.freshness_status
        overall_confidence = primary.confidence
        freshness_confidence = primary.freshness_confidence
    else:
        # Full-image freshness classification when no COCO produce box is matched
        f_status, f_conf, f_probs = freshness_service.classify(image)
        food_category = (
            freshness_service.classify_produce_hint(image)
            if detection_mode == "fast_visual_analysis"
            else "Produce (General)"
        )
        freshness_status = f_status
        overall_confidence = f_conf
        freshness_confidence = f_conf
        detected_objects.append(
            DetectedFoodObject(
                label=food_category,
                confidence=f_conf,
                bbox=None,
                freshness_status=f_status,
                freshness_confidence=f_conf,
                freshness_probabilities=f_probs,
            )
        )

    uncertainty_warning: Optional[str] = None
    if freshness_confidence < 0.65:
        uncertainty_warning = (
            "Prediction confidence is moderate/low. Retake the image in bright, even lighting "
            "and ensure the fruit or vegetable fills most of the frame."
        )
    elif detection_mode == "full_image_classification_fallback":
        uncertainty_warning = (
            "Specific produce bounding box was not matched by YOLOv8n COCO classes "
            "(Apple, Banana, Orange, Broccoli, Carrot); freshness was evaluated on the full image."
        )

    quality_summary = (
        f"Detected {food_category} with visual freshness assessed as '{freshness_status}' "
        f"({freshness_confidence * 100:.1f}% freshness confidence)."
    )

    recommendations = recommendation_service.build_recommendations(
        food_category=food_category,
        freshness_status=freshness_status,
        confidence_score=freshness_confidence,
    )

    record = InspectionRecord(
        inspection_id=inspection_id,
        image_url=image_url,
        food_category=food_category,
        freshness_status=freshness_status,
        confidence_score=overall_confidence,
        freshness_confidence=freshness_confidence,
        uncertainty_warning=uncertainty_warning,
        quality_summary=quality_summary,
        detected_objects=detected_objects,
        recommendations=recommendations,
        model_info=ModelInfo(
            detector_model=settings.yolo_model_name,
            freshness_model=settings.freshness_model_id,
            detection_mode=detection_mode,
        ),
        created_at=datetime.now(timezone.utc).isoformat(),
    )

    await inspection_repository.save(record)
    return record


@router.get("/inspections", response_model=InspectionListResponse)
async def list_inspections(
    freshness: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
) -> InspectionListResponse:
    items = await inspection_repository.list_all(
        freshness=freshness, category=category, limit=limit
    )
    return InspectionListResponse(items=items, total=len(items))


@router.get("/inspections/export.csv")
async def export_inspections_csv() -> Response:
    items = await inspection_repository.list_inspections(limit=500)
    buf = StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "Lot / Inspection ID",
            "Food Category",
            "Freshness Status",
            "ERP Disposition",
            "Shelf-Life Estimate",
            "Freshness Confidence (%)",
            "Detector Model",
            "Created At",
        ]
    )
    for it in items:
        disp = (
            "APPROVED"
            if it.freshness_status == "Fresh"
            else ("QUARANTINE" if it.freshness_status == "Moderately Fresh" else "REJECTED")
        )
        shelf = (
            "5-7 days (Chilled)"
            if it.freshness_status == "Fresh"
            else ("1-2 days (Priority Use)" if it.freshness_status == "Moderately Fresh" else "0 days (Discard)")
        )
        writer.writerow(
            [
                it.inspection_id,
                it.food_category,
                it.freshness_status,
                disp,
                shelf,
                round(it.freshness_confidence * 100, 1),
                it.model_info.detector_model,
                it.created_at.isoformat(),
            ]
        )
    return Response(
        content=buf.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="foodguard_qc_ledger.csv"'},
    )


@router.get("/inspections/{inspection_id}", response_model=InspectionRecord)
async def get_inspection(inspection_id: str) -> InspectionRecord:
    record = await inspection_repository.get_by_id(inspection_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Inspection record not found.")
    return record


@router.delete("/inspections/{inspection_id}")
async def delete_inspection(inspection_id: str) -> dict:
    deleted = await inspection_repository.delete_by_id(inspection_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Inspection record not found.")
    return {"deleted": True, "inspection_id": inspection_id}


@router.get("/inspections/{inspection_id}/report")
async def download_inspection_report(inspection_id: str) -> Response:
    record = await inspection_repository.get_by_id(inspection_id)
    if record is None:
        raise HTTPException(status_code=404, detail="Inspection record not found.")
    pdf_bytes = report_service.generate_inspection_pdf(record)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{inspection_id}_FoodGuard_Report.pdf"'
        },
    )


@router.get("/analytics", response_model=AnalyticsSummary)
async def get_analytics() -> AnalyticsSummary:
    return await inspection_repository.get_analytics()


@router.get("/models/status")
async def get_model_status() -> dict:
    return {
        "detector": food_detection_service.get_status(),
        "freshness": freshness_service.get_status(),
    }
