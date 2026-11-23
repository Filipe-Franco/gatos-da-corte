from uuid import UUID

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.models.entities import InfoSection, Publication
from app.schemas.content import InfoCreate, InfoList, InfoPatch, InfoResponse, PublicationFields, PublicationList, PublicationPatch, PublicationResponse
from app.services import content_service as service


def publication_list(db: Session, limit: int, offset: int, public: bool) -> PublicationList:
    rows, total = service.list_publications(db, limit, offset, public)
    return PublicationList(items=[PublicationResponse.model_validate(row) for row in rows], total=total, limit=limit, offset=offset)


def publication_get(db: Session, item_id: UUID, public: bool) -> PublicationResponse:
    row = service.get_publication(db, item_id, public)
    if row is None:
        raise HTTPException(404, "Publication not found")
    return PublicationResponse.model_validate(row)


def publication_require(db: Session, item_id: UUID) -> Publication:
    row = service.get_publication(db, item_id)
    if row is None:
        raise HTTPException(404, "Publication not found")
    return row


def publication_create(db: Session, payload: PublicationFields) -> PublicationResponse:
    return PublicationResponse.model_validate(service.create_publication(db, payload))


def publication_update(db: Session, item_id: UUID, payload: PublicationPatch | PublicationFields) -> PublicationResponse:
    return PublicationResponse.model_validate(service.update_publication(db, publication_require(db, item_id), payload))


def publication_delete(db: Session, item_id: UUID) -> None:
    service.delete_publication(db, publication_require(db, item_id))


def info_list(db: Session, limit: int, offset: int, public: bool) -> InfoList:
    rows, total = service.list_info(db, limit, offset, public)
    return InfoList(items=[InfoResponse.model_validate(row) for row in rows], total=total, limit=limit, offset=offset)


def info_get(db: Session, item_id: str, public: bool) -> InfoResponse:
    row = service.get_info(db, item_id, public)
    if row is None:
        raise HTTPException(404, "Info section not found")
    return InfoResponse.model_validate(row)


def info_require(db: Session, item_id: str) -> InfoSection:
    row = service.get_info(db, item_id)
    if row is None:
        raise HTTPException(404, "Info section not found")
    return row


def info_create(db: Session, payload: InfoCreate) -> InfoResponse:
    if service.get_info(db, payload.id):
        raise HTTPException(409, "Info section id already exists")
    return InfoResponse.model_validate(service.create_info(db, payload))


def info_update(db: Session, item_id: str, payload: InfoPatch | InfoCreate) -> InfoResponse:
    return InfoResponse.model_validate(service.update_info(db, info_require(db, item_id), payload))


def info_delete(db: Session, item_id: str) -> None:
    service.delete_info(db, info_require(db, item_id))
