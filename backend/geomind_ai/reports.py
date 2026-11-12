import hmac
import math
import os
import sqlite3
import subprocess
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal
from uuid import uuid4

from fastapi import (
    APIRouter, File, Form, Header, HTTPException, Query, UploadFile
)
from fastapi.responses import FileResponse
from PIL import Image, ImageOps, UnidentifiedImageError
from pydantic import BaseModel, Field

router = APIRouter(prefix="/reports", tags=["Community reports"])

ReportCategory = Literal[
    "flooding",
    "blocked_drainage",
    "erosion",
    "pollution",
    "damaged_infrastructure",
    "other",
]

ReviewStatus = Literal["submitted", "under_review", "verified", "rejected"]
LocationVisibility = Literal["private", "approximate", "exact"]

DEFAULT_DB = Path(__file__).resolve().parent / "data" / "community_reports.sqlite3"
DEFAULT_UPLOAD_DIR = Path(__file__).resolve().parent / "data" / "report_uploads"

MAX_IMAGE_BYTES = 5 * 1024 * 1024
MAX_VIDEO_BYTES = 25 * 1024 * 1024
MAX_IMAGES = 3
MAX_VIDEO_SECONDS = 60

IMAGE_FORMATS = {
    "JPEG": ("JPEG", ".jpg"),
    "PNG": ("PNG", ".png"),
    "WEBP": ("WEBP", ".webp"),
}


def database_path() -> Path:
    return Path(os.getenv("GEOMIND_REPORTS_DB", str(DEFAULT_DB)))


def upload_directory() -> Path:
    return Path(os.getenv("GEOMIND_REPORT_UPLOAD_DIR", str(DEFAULT_UPLOAD_DIR)))


def connect():
    path = database_path()
    path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(path, timeout=15)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database():
    # SQLite foreign-key enforcement must be disabled before the
    # migration transaction. The report_media table keeps its original
    # REFERENCES community_reports(id) relationship.
    db = connect()
    try:
        db.execute("PRAGMA foreign_keys=OFF")
        db.execute("BEGIN IMMEDIATE")

        db.execute("""
            CREATE TABLE IF NOT EXISTS community_reports (
                id TEXT PRIMARY KEY,
                category TEXT NOT NULL,
                description TEXT NOT NULL,
                location TEXT NOT NULL,
                latitude REAL,
                longitude REAL,
                created_at TEXT NOT NULL,
                status TEXT NOT NULL DEFAULT 'submitted',
                review_note TEXT
            )
        """)

        columns = {
            row["name"]: row
            for row in db.execute("PRAGMA table_info(community_reports)")
        }

        migrations = {
            "location_visibility": "TEXT NOT NULL DEFAULT 'approximate'",
            "public_location": "TEXT",
            "share_media": "INTEGER NOT NULL DEFAULT 0",
        }

        for name, definition in migrations.items():
            if name not in columns:
                db.execute(
                    f"ALTER TABLE community_reports ADD COLUMN {name} {definition}"
                )

        columns = {
            row["name"]: row
            for row in db.execute("PRAGMA table_info(community_reports)")
        }

        # Older installations declared latitude and longitude NOT NULL.
        # Rebuild only when needed; retain every report and its existing ID.
        if columns["latitude"]["notnull"] or columns["longitude"]["notnull"]:
            db.execute("""
                CREATE TABLE community_reports_new (
                    id TEXT PRIMARY KEY,
                    category TEXT NOT NULL,
                    description TEXT NOT NULL,
                    location TEXT NOT NULL,
                    latitude REAL,
                    longitude REAL,
                    created_at TEXT NOT NULL,
                    status TEXT NOT NULL DEFAULT 'submitted',
                    review_note TEXT,
                    location_visibility TEXT NOT NULL DEFAULT 'approximate',
                    public_location TEXT,
                    share_media INTEGER NOT NULL DEFAULT 0
                )
            """)

            db.execute("""
                INSERT INTO community_reports_new (
                    id, category, description, location,
                    latitude, longitude, created_at, status, review_note,
                    location_visibility, public_location, share_media
                )
                SELECT
                    id, category, description, location,
                    latitude, longitude, created_at, status, review_note,
                    location_visibility, public_location, share_media
                FROM community_reports
            """)

            db.execute("DROP TABLE community_reports")
            db.execute("""
                ALTER TABLE community_reports_new
                RENAME TO community_reports
            """)

        db.execute("""
            CREATE INDEX IF NOT EXISTS idx_community_reports_status
            ON community_reports(status, created_at)
        """)

        db.execute("""
            CREATE TABLE IF NOT EXISTS report_media (
                id TEXT PRIMARY KEY,
                report_id TEXT NOT NULL,
                media_type TEXT NOT NULL,
                file_path TEXT NOT NULL,
                created_at TEXT NOT NULL,
                FOREIGN KEY(report_id) REFERENCES community_reports(id)
            )
        """)

        db.execute("""
            CREATE INDEX IF NOT EXISTS idx_report_media_report
            ON report_media(report_id)
        """)

        db.commit()
        db.execute("PRAGMA foreign_keys=ON")

        violations = db.execute("PRAGMA foreign_key_check").fetchall()
        if violations:
            raise RuntimeError(
                f"Community report database has foreign-key violations: {violations}"
            )
    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


initialize_database()


class ReportSubmission(BaseModel):
    category: ReportCategory
    description: str = Field(min_length=10, max_length=1200)
    location: str = Field(default="", max_length=200)
    latitude: float | None = Field(default=None, ge=-90, le=90)
    longitude: float | None = Field(default=None, ge=-180, le=180)


class ReportReview(BaseModel):
    status: Literal["under_review", "verified", "rejected"]
    review_note: str = Field(default="", max_length=500)


def validate_coordinates(latitude, longitude):
    if (latitude is None) != (longitude is None):
        raise HTTPException(
            status_code=422,
            detail="Provide both coordinates or neither.",
        )

    if latitude is not None:
        if not (-90 <= latitude <= 90 and -180 <= longitude <= 180):
            raise HTTPException(status_code=422, detail="Invalid coordinates.")


def distance_km(lat1, lon1, lat2, lon2):
    lat1, lat2 = math.radians(lat1), math.radians(lat2)
    delta_lat = math.radians(lat2 - lat1)
    delta_lon = math.radians(lon2 - lon1)

    value = (
        math.sin(delta_lat / 2) ** 2
        + math.cos(lat1) * math.cos(lat2)
        * math.sin(delta_lon / 2) ** 2
    )

    return 6371.0 * 2 * math.asin(math.sqrt(min(1.0, value)))


def read_limited(upload: UploadFile, limit: int) -> bytes:
    data = upload.file.read(limit + 1)
    if len(data) > limit:
        raise HTTPException(status_code=413, detail="Uploaded file is too large.")
    if not data:
        raise HTTPException(status_code=400, detail="An uploaded file is empty.")
    return data


def sanitize_image(data: bytes, destination: Path):
    try:
        with Image.open(tempfile.SpooledTemporaryFile()) as unused:
            pass
    except Exception:
        pass

    try:
        import io

        with Image.open(io.BytesIO(data)) as source:
            if source.format not in IMAGE_FORMATS:
                raise HTTPException(
                    status_code=415,
                    detail="Images must be JPEG, PNG or WebP.",
                )

            if source.width * source.height > 25_000_000:
                raise HTTPException(
                    status_code=413,
                    detail="Image dimensions are too large.",
                )

            image = ImageOps.exif_transpose(source).convert("RGB")
            image.save(destination, format="JPEG", quality=88, optimize=True)

    except HTTPException:
        raise
    except (UnidentifiedImageError, OSError, ValueError):
        raise HTTPException(status_code=415, detail="Invalid image file.")


def sanitize_video(data: bytes, destination: Path):
    ffmpeg = os.getenv("GEOMIND_FFMPEG_PATH", "ffmpeg")

    with tempfile.TemporaryDirectory(prefix="geomind-video-") as temp_dir:
        source_path = Path(temp_dir) / "source-video"
        source_path.write_bytes(data)

        command = [
            ffmpeg, "-v", "error", "-y",
            "-i", str(source_path),
            "-t", str(MAX_VIDEO_SECONDS),
            "-map", "0:v:0",
            "-map", "0:a?",
            "-map_metadata", "-1",
            "-map_chapters", "-1",
            "-c:v", "libx264",
            "-pix_fmt", "yuv420p",
            "-preset", "veryfast",
            "-crf", "28",
            "-c:a", "aac",
            "-b:a", "96k",
            "-movflags", "+faststart",
            str(destination),
        ]

        try:
            result = subprocess.run(
                command,
                capture_output=True,
                text=True,
                timeout=120,
                check=False,
            )
        except (FileNotFoundError, subprocess.TimeoutExpired):
            raise HTTPException(
                status_code=503,
                detail="Video processing is temporarily unavailable.",
            )

        if result.returncode != 0 or not destination.exists():
            raise HTTPException(
                status_code=415,
                detail="The video could not be processed. Use a supported MP4 or WebM video.",
            )


def save_evidence(images, video, report_id):
    directory = upload_directory()
    directory.mkdir(parents=True, exist_ok=True)

    saved = []

    try:
        for upload in images:
            if not upload.filename:
                continue

            data = read_limited(upload, MAX_IMAGE_BYTES)
            media_id = str(uuid4())
            destination = directory / f"{media_id}.jpg"
            sanitize_image(data, destination)
            saved.append((media_id, "image", destination))

        if len(saved) > MAX_IMAGES:
            raise HTTPException(
                status_code=400,
                detail=f"You can upload up to {MAX_IMAGES} images.",
            )

        if video and video.filename:
            data = read_limited(video, MAX_VIDEO_BYTES)

            # Only process files with a recognisable video container signature.
            if not (
                data[4:8] == b"ftyp"
                or data.startswith(b"\x1a\x45\xdf\xa3")
            ):
                raise HTTPException(
                    status_code=415,
                    detail="The video file does not have a supported MP4/WebM signature.",
                )

            media_id = str(uuid4())
            destination = directory / f"{media_id}.mp4"
            sanitize_video(data, destination)
            saved.append((media_id, "video", destination))

        return saved

    except Exception:
        for _, _, path in saved:
            path.unlink(missing_ok=True)
        raise


def insert_media(db, report_id, saved):
    created_at = datetime.now(timezone.utc).isoformat()

    for media_id, media_type, path in saved:
        db.execute("""
            INSERT INTO report_media
            (id, report_id, media_type, file_path, created_at)
            VALUES (?, ?, ?, ?, ?)
        """, (media_id, report_id, media_type, str(path), created_at))


@router.post("")
def submit_report(report: ReportSubmission):
    report_id = str(uuid4())
    created_at = datetime.now(timezone.utc).isoformat()

    with connect() as db:
        db.execute("""
            INSERT INTO community_reports
            (id, category, description, location, latitude, longitude,
             created_at, status)
            VALUES (?, ?, ?, ?, ?, ?, ?, 'submitted')
        """, (
            report_id,
            report.category,
            report.description.strip(),
            report.location.strip(),
            report.latitude,
            report.longitude,
            created_at,
        ))

    return {
        "report_id": report_id,
        "status": "submitted",
        "created_at": created_at,
        "message": "Report received. It has not yet been verified.",
    }


@router.post("/with-evidence")
def submit_report_with_evidence(
    category: ReportCategory = Form(...),
    description: str = Form(..., min_length=10, max_length=1200),
    location: str = Form(default="", max_length=200),
    latitude: float | None = Form(default=None, ge=-90, le=90),
    longitude: float | None = Form(default=None, ge=-180, le=180),
    location_visibility: LocationVisibility = Form(default="private"),
    public_location: str = Form(default="", max_length=200),
    share_media: bool = Form(default=False),
    images: list[UploadFile] = File(default=[]),
    video: UploadFile | None = File(default=None),
):
    validate_coordinates(latitude, longitude)

    if location_visibility != "private" and latitude is None:
        raise HTTPException(
            status_code=422,
            detail="Location sharing requires device coordinates.",
        )

    if location_visibility == "approximate" and len(public_location.strip()) < 2:
        raise HTTPException(
            status_code=422,
            detail="Enter an area or community name for approximate sharing.",
        )

    if location_visibility == "exact" and latitude is None:
        raise HTTPException(status_code=422, detail="Exact sharing requires coordinates.")

    if len([item for item in images if item.filename]) > MAX_IMAGES:
        raise HTTPException(status_code=400, detail=f"Upload up to {MAX_IMAGES} images.")

    report_id = str(uuid4())
    created_at = datetime.now(timezone.utc).isoformat()
    saved = save_evidence(images, video, report_id)

    try:
        with connect() as db:
            db.execute("""
                INSERT INTO community_reports
                (id, category, description, location, latitude, longitude,
                 created_at, status, location_visibility, public_location,
                 share_media)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'submitted', ?, ?, ?)
            """, (
                report_id,
                category,
                description.strip(),
                location.strip(),
                latitude,
                longitude,
                created_at,
                location_visibility,
                public_location.strip() if location_visibility == "approximate" else None,
                int(share_media),
            ))

            insert_media(db, report_id, saved)

    except Exception:
        for _, _, path in saved:
            path.unlink(missing_ok=True)
        raise

    return {
        "report_id": report_id,
        "status": "submitted",
        "created_at": created_at,
        "message": "Report received. It has not yet been verified.",
        "media_count": len(saved),
        "notice": "Attachments are user-submitted and are not independently verified.",
    }


@router.get("")
def list_verified_reports(
    limit: int = Query(default=100, ge=1, le=200),
    latitude: float | None = Query(default=None, ge=-90, le=90),
    longitude: float | None = Query(default=None, ge=-180, le=180),
    radius_km: float = Query(default=25, gt=0, le=100),
):
    validate_coordinates(latitude, longitude)

    with connect() as db:
        rows = db.execute("""
            SELECT id, category, description, location,
                   latitude, longitude, created_at, status,
                   location_visibility, public_location, share_media
            FROM community_reports
            WHERE status = 'verified'
            ORDER BY created_at DESC
        """).fetchall()

        reports = []

        for row in rows:
            report = dict(row)
            lat, lon = report["latitude"], report["longitude"]

            # A report without coordinates cannot be assigned a distance.
            if latitude is not None:
                if lat is None or lon is None:
                    continue

                distance = distance_km(latitude, longitude, lat, lon)
                if distance > radius_km:
                    continue

                report["distance_km"] = round(distance, 2)

            visibility = report["location_visibility"] or "approximate"

            # Never expose exact coordinates unless the reporter opted in.
            public_report = {
                "id": report["id"],
                "category": report["category"],
                "description": report["description"],
                "created_at": report["created_at"],
                "status": "verified",
                "location_visibility": visibility,
                "location": (
                    report["public_location"]
                    if visibility == "approximate"
                    else report["location"] if visibility == "exact"
                    else "Location withheld"
                ),
            }

            if visibility == "exact" and lat is not None and lon is not None:
                public_report["latitude"] = lat
                public_report["longitude"] = lon

            if "distance_km" in report:
                public_report["distance_km"] = report["distance_km"]

            if report["share_media"]:
                media_rows = db.execute("""
                    SELECT id, media_type FROM report_media
                    WHERE report_id = ?
                """, (report["id"],)).fetchall()

                public_report["media"] = [
                    {
                        "id": item["id"],
                        "media_type": item["media_type"],
                        "url": f"/reports/media/{item['id']}",
                    }
                    for item in media_rows
                ]
            else:
                public_report["media"] = []

            reports.append(public_report)

    if latitude is not None:
        reports.sort(key=lambda item: (
            item.get("distance_km", float("inf")),
            item["created_at"],
        ))

    reports = reports[:limit]

    return {
        "evidence_type": "self_reported",
        "reports": reports,
        "count": len(reports),
        "notice": (
            "These are community-submitted reports reviewed by a moderator. "
            "Attachments are user-submitted and are not independently verified. "
            "They are not official emergency alerts or guaranteed ground truth."
        ),
    }


@router.get("/media/{media_id}")
def get_verified_media(media_id: str):
    with connect() as db:
        row = db.execute("""
            SELECT m.file_path, m.media_type, r.status, r.share_media
            FROM report_media m
            JOIN community_reports r ON r.id = m.report_id
            WHERE m.id = ?
        """, (media_id,)).fetchone()

    if not row or row["status"] != "verified" or not row["share_media"]:
        raise HTTPException(status_code=404, detail="Media not found.")

    path = Path(row["file_path"]).resolve()
    allowed_root = upload_directory().resolve()

    if allowed_root not in path.parents or not path.is_file():
        raise HTTPException(status_code=404, detail="Media not found.")

    media_type = "image/jpeg" if row["media_type"] == "image" else "video/mp4"

    return FileResponse(
        path,
        media_type=media_type,
        headers={"X-Content-Type-Options": "nosniff"},
    )


@router.post("/{report_id}/review")
def review_report(
    report_id: str,
    review: ReportReview,
    x_review_token: str | None = Header(default=None),
):
    configured_token = os.getenv("GEOMIND_REPORT_REVIEW_TOKEN")

    if not configured_token:
        raise HTTPException(
            status_code=503,
            detail="Report moderation is not configured on this server.",
        )

    if not x_review_token or not hmac.compare_digest(
        x_review_token, configured_token
    ):
        raise HTTPException(status_code=403, detail="Invalid review credentials.")

    with connect() as db:
        cursor = db.execute("""
            UPDATE community_reports
            SET status = ?, review_note = ?
            WHERE id = ?
        """, (
            review.status,
            review.review_note.strip(),
            report_id,
        ))

        if cursor.rowcount == 0:
            raise HTTPException(status_code=404, detail="Report not found.")

    return {
        "report_id": report_id,
        "status": review.status,
        "message": "Report review status updated.",
    }
