from io import BytesIO
from unittest.mock import patch
from fastapi.testclient import TestClient
from PIL import Image

from app.main import app
from app.schemas.inspection import BoundingBox
from app.services.food_detection_service import RawDetection


def _make_test_image_bytes() -> bytes:
    img = Image.new("RGB", (224, 224), color=(220, 40, 40))
    buf = BytesIO()
    img.save(buf, format="JPEG")
    return buf.getvalue()


def test_health_and_models_status() -> None:
    with TestClient(app) as client:
        res = client.get("/api/v1/health")
        assert res.status_code == 200
        data = res.json()
        assert data["status"] == "ok"
        assert data["app_name"] == "FoodGuard AI"

        m_res = client.get("/api/v1/models/status")
        assert m_res.status_code == 200
        m_data = m_res.json()
        assert "detector" in m_data
        assert "freshness" in m_data


def test_scan_rejects_invalid_file_type() -> None:
    with TestClient(app) as client:
        res = client.post(
            "/api/v1/inspections/scan",
            files={"file": ("notes.txt", b"not an image", "text/plain")},
        )
        assert res.status_code == 400


def test_scan_history_analytics_and_pdf_flow() -> None:
    img_bytes = _make_test_image_bytes()
    crop = Image.new("RGB", (100, 100), color=(220, 40, 40))
    fake_det = RawDetection(
        label="Apple",
        confidence=0.92,
        bbox=BoundingBox(x1=0.1, y1=0.1, x2=0.8, y2=0.8, width=0.7, height=0.7),
        crop=crop,
    )

    with (
        patch(
            "app.api.inspections.food_detection_service.detect_produce",
            return_value=([fake_det], "yolov8_object_detection"),
        ),
        patch(
            "app.api.inspections.freshness_service.classify",
            return_value=("Fresh", 0.91, {"fresh": 0.91, "spoiled": 0.09}),
        ),
        TestClient(app) as client,
    ):
        scan_res = client.post(
            "/api/v1/inspections/scan",
            files={"file": ("apple.jpg", img_bytes, "image/jpeg")},
        )
        assert scan_res.status_code == 200
        record = scan_res.json()
        inspection_id = record["inspection_id"]
        assert record["food_category"] == "Apple"
        assert record["freshness_status"] == "Fresh"
        assert len(record["detected_objects"]) == 1

        list_res = client.get("/api/v1/inspections")
        assert list_res.status_code == 200
        assert any(item["inspection_id"] == inspection_id for item in list_res.json()["items"])

        analytics_res = client.get("/api/v1/analytics")
        assert analytics_res.status_code == 200
        assert analytics_res.json()["total_inspections"] >= 1

        pdf_res = client.get(f"/api/v1/inspections/{inspection_id}/report")
        assert pdf_res.status_code == 200
        assert pdf_res.headers["content-type"] == "application/pdf"
        assert pdf_res.content[:4] == b"%PDF"

        del_res = client.delete(f"/api/v1/inspections/{inspection_id}")
        assert del_res.status_code == 200
        assert del_res.json()["deleted"] is True
