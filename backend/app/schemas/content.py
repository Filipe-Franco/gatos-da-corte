from datetime import datetime
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator


def to_camel(value: str) -> str:
    first, *rest = value.split("_")
    return first + "".join(part.capitalize() for part in rest)


class ContentSchema(BaseModel):
    model_config = ConfigDict(from_attributes=True, alias_generator=to_camel, populate_by_name=True, extra="forbid")


class PublicationFields(ContentSchema):
    title: str = Field(min_length=1, max_length=120)
    body: str = Field(min_length=1, max_length=3000)
    status: Literal["draft", "published"] = "draft"

    @field_validator("title", "body")
    @classmethod
    def non_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("must not be blank")
        return value.strip()


class PublicationPatch(ContentSchema):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    body: str | None = Field(default=None, min_length=1, max_length=3000)
    status: Literal["draft", "published"] | None = None

    @field_validator("title", "body")
    @classmethod
    def non_blank(cls, value: str | None) -> str | None:
        if value is not None and not value.strip():
            raise ValueError("must not be blank")
        return value.strip() if value is not None else None

    @model_validator(mode="after")
    def valid_patch(self):
        if not self.model_fields_set or any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("provide at least one non-null field")
        return self


class PublicationResponse(PublicationFields):
    id: UUID
    created_at: datetime
    updated_at: datetime


class PublicationList(ContentSchema):
    items: list[PublicationResponse]
    total: int
    limit: int
    offset: int


class InfoAction(ContentSchema):
    label: str = Field(min_length=1, max_length=80)
    route: Literal["Cats", "Campaigns"]


class InfoFields(ContentSchema):
    title: str = Field(min_length=1, max_length=120)
    body: str = Field(min_length=1)
    actions: list[InfoAction] = Field(default_factory=list, max_length=2)
    position: int = Field(default=0, ge=0)
    published: bool = False

    @field_validator("title", "body")
    @classmethod
    def non_blank(cls, value: str) -> str:
        if not value.strip():
            raise ValueError("must not be blank")
        return value.strip()


class InfoCreate(InfoFields):
    id: str = Field(min_length=1, max_length=40, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")


class InfoPatch(ContentSchema):
    title: str | None = Field(default=None, min_length=1, max_length=120)
    body: str | None = Field(default=None, min_length=1)
    actions: list[InfoAction] | None = Field(default=None, max_length=2)
    position: int | None = Field(default=None, ge=0)
    published: bool | None = None

    @field_validator("title", "body")
    @classmethod
    def non_blank(cls, value: str | None) -> str | None:
        if value is not None and not value.strip():
            raise ValueError("must not be blank")
        return value.strip() if value is not None else None

    @model_validator(mode="after")
    def valid_patch(self):
        if not self.model_fields_set or any(getattr(self, field) is None for field in self.model_fields_set):
            raise ValueError("provide at least one non-null field")
        return self


class InfoResponse(InfoCreate):
    created_at: datetime
    updated_at: datetime


class InfoList(ContentSchema):
    items: list[InfoResponse]
    total: int
    limit: int
    offset: int
