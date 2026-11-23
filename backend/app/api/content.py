from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy.orm import Session

from app.controllers import content_controller as controller
from app.core.config import settings
from app.db.database import get_db
from app.schemas.content import InfoCreate, InfoList, InfoPatch, InfoResponse, PublicationFields, PublicationList, PublicationPatch, PublicationResponse

router = APIRouter(tags=["content"])


def require_development() -> None:
    if settings.app_env != "development":
        raise HTTPException(404, "Not found")


admin = APIRouter(prefix="/admin", dependencies=[Depends(require_development)], tags=["content-admin"])


@router.get("/publications", response_model=PublicationList)
def list_publications(db: Annotated[Session, Depends(get_db)], limit: Annotated[int, Query(ge=1, le=100)] = 20, offset: Annotated[int, Query(ge=0)] = 0):
    return controller.publication_list(db, limit, offset, True)


@router.get("/publications/{item_id}", response_model=PublicationResponse)
def get_publication(item_id: UUID, db: Annotated[Session, Depends(get_db)]):
    return controller.publication_get(db, item_id, True)


@admin.get("/publications", response_model=PublicationList)
def list_admin_publications(db: Annotated[Session, Depends(get_db)], limit: Annotated[int, Query(ge=1, le=100)] = 20, offset: Annotated[int, Query(ge=0)] = 0):
    return controller.publication_list(db, limit, offset, False)


@admin.post("/publications", response_model=PublicationResponse, status_code=201)
def create_admin_publication(payload: PublicationFields, db: Annotated[Session, Depends(get_db)]):
    return controller.publication_create(db, payload)


@admin.get("/publications/{item_id}", response_model=PublicationResponse)
def get_admin_publication(item_id: UUID, db: Annotated[Session, Depends(get_db)]):
    return controller.publication_get(db, item_id, False)


@admin.patch("/publications/{item_id}", response_model=PublicationResponse)
def patch_admin_publication(item_id: UUID, payload: PublicationPatch, db: Annotated[Session, Depends(get_db)]):
    return controller.publication_update(db, item_id, payload)


@admin.put("/publications/{item_id}", response_model=PublicationResponse)
def put_admin_publication(item_id: UUID, payload: PublicationFields, db: Annotated[Session, Depends(get_db)]):
    return controller.publication_update(db, item_id, payload)


@admin.delete("/publications/{item_id}", status_code=204)
def delete_admin_publication(item_id: UUID, db: Annotated[Session, Depends(get_db)]):
    controller.publication_delete(db, item_id)
    return Response(status_code=204)


@router.get("/info-sections", response_model=InfoList)
def list_info(db: Annotated[Session, Depends(get_db)], limit: Annotated[int, Query(ge=1, le=100)] = 20, offset: Annotated[int, Query(ge=0)] = 0):
    return controller.info_list(db, limit, offset, True)


@router.get("/info-sections/{item_id}", response_model=InfoResponse)
def get_info(item_id: str, db: Annotated[Session, Depends(get_db)]):
    return controller.info_get(db, item_id, True)


@admin.get("/info-sections", response_model=InfoList)
def list_admin_info(db: Annotated[Session, Depends(get_db)], limit: Annotated[int, Query(ge=1, le=100)] = 20, offset: Annotated[int, Query(ge=0)] = 0):
    return controller.info_list(db, limit, offset, False)


@admin.post("/info-sections", response_model=InfoResponse, status_code=201)
def create_admin_info(payload: InfoCreate, db: Annotated[Session, Depends(get_db)]):
    return controller.info_create(db, payload)


@admin.get("/info-sections/{item_id}", response_model=InfoResponse)
def get_admin_info(item_id: str, db: Annotated[Session, Depends(get_db)]):
    return controller.info_get(db, item_id, False)


@admin.patch("/info-sections/{item_id}", response_model=InfoResponse)
def patch_admin_info(item_id: str, payload: InfoPatch, db: Annotated[Session, Depends(get_db)]):
    return controller.info_update(db, item_id, payload)


@admin.put("/info-sections/{item_id}", response_model=InfoResponse)
def put_admin_info(item_id: str, payload: InfoCreate, db: Annotated[Session, Depends(get_db)]):
    if payload.id != item_id:
        raise HTTPException(422, "Body id must match path id")
    return controller.info_update(db, item_id, payload)


@admin.delete("/info-sections/{item_id}", status_code=204)
def delete_admin_info(item_id: str, db: Annotated[Session, Depends(get_db)]):
    controller.info_delete(db, item_id)
    return Response(status_code=204)


router.include_router(admin)
