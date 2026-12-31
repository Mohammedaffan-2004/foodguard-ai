import json
from collections import Counter, defaultdict
from typing import List, Optional
from app.core.database import db_manager
from app.schemas.inspection import (
    AnalyticsSummary,
    CategoryCount,
    DailyActivityPoint,
    FreshnessCount,
    InspectionRecord,
)


class InspectionRepository:
    """Persists and queries food inspections across MongoDB or local SQLite fallback."""

    COLLECTION = "inspections"

    async def save(self, record: InspectionRecord) -> InspectionRecord:
        if db_manager.backend_mode == "mongodb" and db_manager.db is not None:
            doc = record.model_dump()
            await db_manager.db[self.COLLECTION].insert_one(doc)
            return record

        if db_manager.sqlite_conn is not None:
            db_manager.sqlite_conn.execute(
                """
                INSERT INTO inspections (
                    inspection_id, image_url, food_category, freshness_status,
                    confidence_score, freshness_confidence, uncertainty_warning,
                    quality_summary, detected_objects_json, recommendations_json,
                    model_info_json, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    record.inspection_id,
                    record.image_url,
                    record.food_category,
                    record.freshness_status,
                    record.confidence_score,
                    record.freshness_confidence,
                    record.uncertainty_warning,
                    record.quality_summary,
                    json.dumps([obj.model_dump() for obj in record.detected_objects]),
                    json.dumps(record.recommendations.model_dump()),
                    json.dumps(record.model_info.model_dump()),
                    record.created_at,
                ),
            )
            db_manager.sqlite_conn.commit()
        return record

    async def list_all(
        self,
        freshness: Optional[str] = None,
        category: Optional[str] = None,
        limit: int = 100,
    ) -> List[InspectionRecord]:
        if db_manager.backend_mode == "mongodb" and db_manager.db is not None:
            query = {}
            if freshness:
                query["freshness_status"] = freshness
            if category:
                query["food_category"] = category
            cursor = (
                db_manager.db[self.COLLECTION]
                .find(query, {"_id": 0})
                .sort("created_at", -1)
                .limit(limit)
            )
            docs = await cursor.to_list(length=limit)
            return [InspectionRecord(**doc) for doc in docs]

        if db_manager.sqlite_conn is None:
            return []

        sql = "SELECT * FROM inspections WHERE 1=1"
        params: list = []
        if freshness:
            sql += " AND freshness_status = ?"
            params.append(freshness)
        if category:
            sql += " AND food_category = ?"
            params.append(category)
        sql += " ORDER BY created_at DESC LIMIT ?"
        params.append(limit)

        rows = db_manager.sqlite_conn.execute(sql, params).fetchall()
        return [self._row_to_record(row) for row in rows]

    async def get_by_id(self, inspection_id: str) -> Optional[InspectionRecord]:
        if db_manager.backend_mode == "mongodb" and db_manager.db is not None:
            doc = await db_manager.db[self.COLLECTION].find_one(
                {"inspection_id": inspection_id}, {"_id": 0}
            )
            return InspectionRecord(**doc) if doc else None

        if db_manager.sqlite_conn is None:
            return None

        row = db_manager.sqlite_conn.execute(
            "SELECT * FROM inspections WHERE inspection_id = ?", (inspection_id,)
        ).fetchone()
        return self._row_to_record(row) if row else None

    async def delete_by_id(self, inspection_id: str) -> bool:
        if db_manager.backend_mode == "mongodb" and db_manager.db is not None:
            res = await db_manager.db[self.COLLECTION].delete_one({"inspection_id": inspection_id})
            return res.deleted_count > 0

        if db_manager.sqlite_conn is None:
            return False

        cur = db_manager.sqlite_conn.execute(
            "DELETE FROM inspections WHERE inspection_id = ?", (inspection_id,)
        )
        db_manager.sqlite_conn.commit()
        return cur.rowcount > 0

    async def get_analytics(self) -> AnalyticsSummary:
        records = await self.list_all(limit=500)
        total = len(records)

        fresh_count = sum(1 for r in records if r.freshness_status == "Fresh")
        mod_count = sum(1 for r in records if r.freshness_status == "Moderately Fresh")
        spoiled_count = sum(1 for r in records if r.freshness_status == "Spoiled")

        avg_conf = round(sum(r.freshness_confidence for r in records) / total, 4) if total else 0.0

        cat_counter = Counter(r.food_category for r in records)
        category_distribution = [
            CategoryCount(category=cat, count=cnt)
            for cat, cnt in cat_counter.most_common()
        ]

        freshness_distribution = [
            FreshnessCount(status="Fresh", count=fresh_count),
            FreshnessCount(status="Moderately Fresh", count=mod_count),
            FreshnessCount(status="Spoiled", count=spoiled_count),
        ]

        daily: dict = defaultdict(lambda: {"fresh": 0, "moderately_fresh": 0, "spoiled": 0, "total": 0})
        for r in records:
            day = r.created_at[:10]
            daily[day]["total"] += 1
            if r.freshness_status == "Fresh":
                daily[day]["fresh"] += 1
            elif r.freshness_status == "Moderately Fresh":
                daily[day]["moderately_fresh"] += 1
            else:
                daily[day]["spoiled"] += 1

        recent_activity = [
            DailyActivityPoint(date=day, **counts)
            for day, counts in sorted(daily.items())[-14:]
        ]

        return AnalyticsSummary(
            total_inspections=total,
            fresh_count=fresh_count,
            moderately_fresh_count=mod_count,
            spoiled_count=spoiled_count,
            average_confidence=avg_conf,
            category_distribution=category_distribution,
            freshness_distribution=freshness_distribution,
            recent_activity=recent_activity,
            recent_inspections=records[:6],
        )

    @staticmethod
    def _row_to_record(row) -> InspectionRecord:
        return InspectionRecord(
            inspection_id=row["inspection_id"],
            image_url=row["image_url"],
            food_category=row["food_category"],
            freshness_status=row["freshness_status"],
            confidence_score=row["confidence_score"],
            freshness_confidence=row["freshness_confidence"],
            uncertainty_warning=row["uncertainty_warning"],
            quality_summary=row["quality_summary"],
            detected_objects=json.loads(row["detected_objects_json"]),
            recommendations=json.loads(row["recommendations_json"]),
            model_info=json.loads(row["model_info_json"]),
            created_at=row["created_at"],
        )


inspection_repository = InspectionRepository()
