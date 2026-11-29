import io
import os
import re
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException, UploadFile
from PIL import Image, ImageOps, UnidentifiedImageError

from app.core.config import settings

CAT_MAX_BYTES = 8 * 1024 * 1024
MED_MAX_BYTES = 10 * 1024 * 1024
MAX_ATTACHMENTS = 3
Image.MAX_IMAGE_PIXELS = 20_000_000


def storage_path(kind: str, name: str) -> Path:
    # Nomes gerados pelo servidor e diretórios permitidos impedem percorrer caminhos arbitrários.
    if kind not in {"cats", "medications"} or not re.fullmatch(r"[0-9a-f]{32}(?:\.jpg|\.pdf)?", name):
        raise ValueError("Invalid stored file name")
    return Path(settings.storage_dir).resolve() / kind / name


def save_bytes(kind: str, data: bytes, extension: str) -> str:
    name = f"{uuid4().hex}{extension}"
    path = storage_path(kind, name)
    path.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.chmod(path.parent, 0o700)
    # O_EXCL não substitui arquivos existentes; 0600 limita a leitura no host local.
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    try:
        with os.fdopen(fd, "wb") as output:
            output.write(data)
    except BaseException:
        path.unlink(missing_ok=True)
        raise
    return name


def remove_file(kind: str, name: str) -> None:
    storage_path(kind, name).unlink(missing_ok=True)


def cat_name_from_url(url: str) -> str | None:
    match = re.fullmatch(r"/api/v1/media/cats/([0-9a-f]{32}\.jpg)", url)
    return match.group(1) if match else None


async def read_limited(file: UploadFile, max_bytes: int) -> bytes:
    # Lê em blocos para rejeitar arquivos grandes mesmo se Content-Length subestimar o corpo.
    chunks: list[bytes] = []
    size = 0
    while chunk := await file.read(min(1024 * 1024, max_bytes + 1 - size)):
        size += len(chunk)
        if size > max_bytes:
            raise HTTPException(413, "Arquivo excede o limite permitido")
        chunks.append(chunk)
    if size == 0:
        raise HTTPException(422, "Arquivo vazio")
    return b"".join(chunks)


def normalized_jpeg(data: bytes, *, max_pixels: int = 20_000_000) -> bytes:
    try:
        # Decodificar e regravar elimina metadados e padroniza PNG/JPEG para JPEG.
        with Image.open(io.BytesIO(data)) as image:
            if image.format not in {"JPEG", "PNG"} or image.width * image.height > max_pixels:
                raise HTTPException(422, "Imagem inválida ou grande demais")
            image.verify()
        with Image.open(io.BytesIO(data)) as image:
            image = ImageOps.exif_transpose(image)
            if image.mode in {"RGBA", "LA", "P"}:
                rgba = image.convert("RGBA")
                background = Image.new("RGB", rgba.size, "white")
                background.paste(rgba, mask=rgba.getchannel("A"))
                image = background
            else:
                image = image.convert("RGB")
            output = io.BytesIO()
            image.save(output, format="JPEG", quality=85, optimize=True)
            return output.getvalue()
    except (UnidentifiedImageError, OSError, ValueError, Image.DecompressionBombError, Image.DecompressionBombWarning) as exc:
        raise HTTPException(422, "Imagem inválida") from exc


def validated_medication_file(data: bytes) -> tuple[bytes, str, str]:
    if data.startswith(b"%PDF-") and b"%%EOF" in data[-2048:]:
        return data, "application/pdf", ".pdf"
    return normalized_jpeg(data), "image/jpeg", ".jpg"


def safe_original_name(name: str | None) -> str:
    cleaned = re.sub(r"[^\w. -]", "_", (name or "anexo").split("/")[-1].split("\\")[-1])
    return cleaned[:180] or "anexo"
