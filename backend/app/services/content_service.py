from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.entities import InfoSection, Publication
from app.schemas.content import InfoCreate, InfoPatch, PublicationFields, PublicationPatch


def list_publications(db: Session, limit: int, offset: int, public: bool = False):
    filters = [Publication.status == "published"] if public else []
    total = db.scalar(select(func.count(Publication.id)).where(*filters)) or 0
    rows = db.scalars(select(Publication).where(*filters).order_by(Publication.created_at.desc(), Publication.id).limit(limit).offset(offset)).all()
    return list(rows), total


def get_publication(db: Session, item_id: UUID, public: bool = False) -> Publication | None:
    filters = [Publication.id == item_id]
    if public:
        filters.append(Publication.status == "published")
    return db.scalar(select(Publication).where(*filters))


def create_publication(db: Session, payload: PublicationFields) -> Publication:
    row = Publication(**payload.model_dump())
    db.add(row); db.commit(); db.refresh(row)
    return row


def update_publication(db: Session, row: Publication, payload: PublicationPatch | PublicationFields) -> Publication:
    for field, value in payload.model_dump(exclude_unset=isinstance(payload, PublicationPatch)).items():
        setattr(row, field, value)
    db.commit(); db.refresh(row)
    return row


def delete_publication(db: Session, row: Publication) -> None:
    db.delete(row); db.commit()


def list_info(db: Session, limit: int, offset: int, public: bool = False):
    filters = [InfoSection.published.is_(True)] if public else []
    total = db.scalar(select(func.count(InfoSection.id)).where(*filters)) or 0
    rows = db.scalars(select(InfoSection).where(*filters).order_by(InfoSection.position, InfoSection.id).limit(limit).offset(offset)).all()
    return list(rows), total


def get_info(db: Session, item_id: str, public: bool = False) -> InfoSection | None:
    filters = [InfoSection.id == item_id]
    if public:
        filters.append(InfoSection.published.is_(True))
    return db.scalar(select(InfoSection).where(*filters))


def create_info(db: Session, payload: InfoCreate) -> InfoSection:
    row = InfoSection(**payload.model_dump())
    db.add(row); db.commit(); db.refresh(row)
    return row


def update_info(db: Session, row: InfoSection, payload: InfoPatch | InfoCreate) -> InfoSection:
    for field, value in payload.model_dump(exclude_unset=isinstance(payload, InfoPatch), exclude={"id"}).items():
        setattr(row, field, value)
    db.commit(); db.refresh(row)
    return row


def delete_info(db: Session, row: InfoSection) -> None:
    db.delete(row); db.commit()
