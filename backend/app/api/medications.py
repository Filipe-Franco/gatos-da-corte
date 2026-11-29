from typing import Annotated
from uuid import UUID
from pydantic import ValidationError

from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.controllers import medication_controller as controller
from app.core.config import settings
from app.db.database import get_db
from app.models.enums import MedicationStatus
from app.schemas.medication import MedicationRequestCreate, MedicationRequestAdminList, MedicationRequestAdminResponse, MedicationReceipt, MedicationStatusPatch
from app.models.entities import MedicationAttachment
from app.services.medication_service import create_request_with_attachments
from app.services.upload_service import MAX_ATTACHMENTS, MED_MAX_BYTES, read_limited, remove_file, safe_original_name, save_bytes, storage_path, validated_medication_file


def require_development() -> None:
    if settings.app_env != "development":
        raise HTTPException(status_code=404, detail="Not found")


router = APIRouter(tags=["medication-requests"], dependencies=[Depends(require_development)])
admin_router = APIRouter(prefix="/admin/medication-requests", tags=["medication-requests-admin"], dependencies=[Depends(require_development)])


@router.post("/medication-requests", response_model=MedicationReceipt, status_code=201)
def submit(payload: MedicationRequestCreate, db: Annotated[Session, Depends(get_db)]):
    return controller.submit(db, payload)


@router.post("/medication-requests/with-attachments", response_model=MedicationReceipt, status_code=201)
async def submit_with_attachments(
    db: Annotated[Session, Depends(get_db)],
    payload_json: Annotated[str, Form(max_length=8000)],
    files: Annotated[list[UploadFile] | None, File()] = None,
):
    try:
        payload = MedicationRequestCreate.model_validate_json(payload_json)
    except ValidationError as exc:
        raise HTTPException(422, "Dados do pedido inválidos") from exc
    selected = files or []
    if len(selected) > MAX_ATTACHMENTS:
        raise HTTPException(422, "Máximo de três anexos")
    prepared: list[tuple[bytes, str, str, str]] = []
    for file in selected:
        data = await read_limited(file, MED_MAX_BYTES)
        normalized, mime_type, extension = validated_medication_file(data)
        prepared.append((normalized, safe_original_name(file.filename), mime_type, extension))
    # Arquivo e banco não compartilham transação; guardamos os nomes para limpar falhas de gravação.
    stored: list[str] = []
    try:
        metadata = []
        for data, original_name, mime_type, extension in prepared:
            name = save_bytes("medications", data, extension)
            stored.append(name)
            metadata.append((name, original_name, mime_type, len(data)))
        item = create_request_with_attachments(db, payload, metadata)
        return MedicationReceipt.model_validate(item).model_copy(update={"attachment_count": len(metadata)})
    except Exception:
        db.rollback()
        for name in stored:
            remove_file("medications", name)
        raise


@admin_router.get("", response_model=MedicationRequestAdminList)
def list_admin(db: Annotated[Session, Depends(get_db)], limit: Annotated[int, Query(ge=1, le=100)] = 20, offset: Annotated[int, Query(ge=0)] = 0, request_status: Annotated[MedicationStatus | None, Query(alias="status")] = None):
    return controller.list_admin(db, limit, offset, request_status)


@admin_router.get("/{request_id}", response_model=MedicationRequestAdminResponse)
def get_admin(request_id: UUID, db: Annotated[Session, Depends(get_db)]):
    return controller.get_admin(db, request_id)


@admin_router.get("/{request_id}/attachments")
def list_attachments(request_id: UUID, db: Annotated[Session, Depends(get_db)]):
    controller.get_admin(db, request_id)
    rows = db.scalars(select(MedicationAttachment).where(MedicationAttachment.request_id == request_id).order_by(MedicationAttachment.created_at)).all()
    return [{"id": row.id, "name": row.original_name, "mimeType": row.mime_type, "sizeBytes": row.size_bytes} for row in rows]


@admin_router.get("/{request_id}/attachments/{attachment_id}/download")
def download_attachment(request_id: UUID, attachment_id: UUID, db: Annotated[Session, Depends(get_db)]):
    row = db.scalar(select(MedicationAttachment).where(MedicationAttachment.id == attachment_id, MedicationAttachment.request_id == request_id))
    if row is None:
        raise HTTPException(404, "Attachment not found")
    path = storage_path("medications", row.stored_name)
    if not path.is_file():
        raise HTTPException(404, "Attachment not found")
    filename = "documento.pdf" if row.mime_type == "application/pdf" else "documento.jpg"
    return FileResponse(path, media_type="application/octet-stream", filename=filename,
                        headers={"Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"})


@admin_router.patch("/{request_id}/status", response_model=MedicationRequestAdminResponse)
def patch_status(request_id: UUID, payload: MedicationStatusPatch, db: Annotated[Session, Depends(get_db)]):
    return controller.patch_status(db, request_id, payload.status, payload.internal_notes)


router.include_router(admin_router)
