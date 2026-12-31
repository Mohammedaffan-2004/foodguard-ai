from fpdf import FPDF
from fpdf.enums import XPos, YPos
from app.schemas.inspection import InspectionRecord


def _safe_text(value: str) -> str:
    return value.encode("latin-1", errors="replace").decode("latin-1")


class ReportService:
    """Generates downloadable PDF inspection reports using fpdf2."""

    def generate_inspection_pdf(self, record: InspectionRecord) -> bytes:
        pdf = FPDF()
        pdf.set_left_margin(14)
        pdf.set_right_margin(14)
        pdf.set_auto_page_break(auto=True, margin=15)
        pdf.add_page()

        # Header
        pdf.set_fill_color(22, 163, 74)
        pdf.rect(0, 0, 210, 28, "F")
        pdf.set_text_color(255, 255, 255)
        pdf.set_font("Helvetica", "B", 18)
        pdf.set_xy(14, 7)
        pdf.cell(
            0,
            8,
            "FoodGuard AI - Food Quality Inspection Report",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        pdf.set_font("Helvetica", "", 10)
        pdf.set_x(14)
        pdf.cell(
            0,
            6,
            "Intelligent Food Quality and Freshness Detection System",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )

        pdf.set_text_color(30, 41, 59)
        pdf.set_xy(14, 36)

        # Metadata
        pdf.set_font("Helvetica", "B", 12)
        pdf.cell(0, 8, "1. Inspection Summary", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_font("Helvetica", "", 10)
        rows = [
            ("Inspection ID", record.inspection_id),
            ("Date & Time (UTC)", record.created_at),
            ("Detected Food Category", record.food_category),
            ("Freshness Status", record.freshness_status),
            ("Freshness Confidence", f"{record.freshness_confidence * 100:.1f}%"),
            ("Overall Confidence", f"{record.confidence_score * 100:.1f}%"),
            ("Detector Model", record.model_info.detector_model),
            ("Freshness Model", record.model_info.freshness_model),
        ]
        for label, val in rows:
            pdf.set_x(14)
            pdf.set_font("Helvetica", "B", 10)
            pdf.cell(54, 7, _safe_text(f"{label}:"), border=0)
            pdf.set_font("Helvetica", "", 10)
            pdf.cell(0, 7, _safe_text(str(val)), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        pdf.ln(3)
        pdf.set_x(14)
        pdf.set_font("Helvetica", "B", 11)
        pdf.cell(0, 7, "Quality Assessment", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_x(14)
        pdf.set_font("Helvetica", "", 10)
        pdf.multi_cell(0, 6, _safe_text(record.quality_summary), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        if record.uncertainty_warning:
            pdf.ln(2)
            pdf.set_x(14)
            pdf.set_text_color(180, 83, 9)
            pdf.set_font("Helvetica", "B", 10)
            pdf.multi_cell(
                0,
                6,
                _safe_text(f"Warning: {record.uncertainty_warning}"),
                new_x=XPos.LMARGIN,
                new_y=YPos.NEXT,
            )
            pdf.set_text_color(30, 41, 59)

        # Detected Objects
        if record.detected_objects:
            pdf.ln(3)
            pdf.set_x(14)
            pdf.set_font("Helvetica", "B", 12)
            pdf.cell(0, 8, "2. Detected Items", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.set_font("Helvetica", "", 10)
            for idx, obj in enumerate(record.detected_objects, start=1):
                pdf.set_x(14)
                line = (
                    f"{idx}. {obj.label} | Freshness: {obj.freshness_status} "
                    f"({obj.freshness_confidence * 100:.1f}%) | Detector Conf: {obj.confidence * 100:.1f}%"
                )
                pdf.cell(0, 6, _safe_text(line), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        # Recommendations
        pdf.ln(3)
        pdf.set_x(14)
        pdf.set_font("Helvetica", "B", 12)
        pdf.cell(
            0,
            8,
            "3. Storage & Handling Recommendations",
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )
        pdf.set_x(14)
        pdf.set_font("Helvetica", "B", 10)
        pdf.cell(0, 6, "Refrigeration Guidance:", new_x=XPos.LMARGIN, new_y=YPos.NEXT)
        pdf.set_x(14)
        pdf.set_font("Helvetica", "", 10)
        pdf.multi_cell(
            0,
            6,
            _safe_text(record.recommendations.refrigeration_guidance),
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )

        for section_title, items in [
            ("Storage Tips", record.recommendations.storage_tips),
            ("Handling Tips", record.recommendations.handling_tips),
            ("Preservation Tips", record.recommendations.preservation_tips),
            ("Quality Warnings", record.recommendations.warnings),
        ]:
            if not items:
                continue
            pdf.ln(2)
            pdf.set_x(14)
            pdf.set_font("Helvetica", "B", 10)
            pdf.cell(0, 6, _safe_text(section_title + ":"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)
            pdf.set_font("Helvetica", "", 10)
            for item in items:
                pdf.set_x(14)
                pdf.multi_cell(0, 6, _safe_text(f"- {item}"), new_x=XPos.LMARGIN, new_y=YPos.NEXT)

        # Disclaimer
        pdf.ln(5)
        pdf.set_x(14)
        pdf.set_font("Helvetica", "I", 9)
        pdf.set_text_color(100, 116, 139)
        pdf.multi_cell(
            0,
            5,
            _safe_text(f"Disclaimer: {record.recommendations.disclaimer}"),
            new_x=XPos.LMARGIN,
            new_y=YPos.NEXT,
        )

        return bytes(pdf.output())


report_service = ReportService()
