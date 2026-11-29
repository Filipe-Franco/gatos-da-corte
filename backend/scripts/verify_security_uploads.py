"""Smoke test against the local development DB; creates and removes fictitious records."""

import io
import secrets

from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import select

from app.db.database import SessionLocal
from app.core.config import settings
from app.main import app
from app.models.entities import Admin, AdminSession, Cat, CatPhoto, MedicationAttachment, MedicationRequest
from app.services.admin_auth_service import hash_password
from app.services.upload_service import cat_name_from_url, remove_file


def check(response, expected: int):
    assert response.status_code == expected, (response.status_code, response.text[:300])
    return response


def main():
    password = secrets.token_urlsafe(24)
    new_password = secrets.token_urlsafe(24)
    reset_code = secrets.token_urlsafe(32)
    previous_reset_code = settings.admin_reset_code
    email = f"security-test-{secrets.token_hex(8)}@example.invalid"
    admin_id = cat_id = request_id = None
    photo_name = None
    medicine_names = []
    try:
        with SessionLocal() as db:
            admin = Admin(name="Security test", email=email, password_hash=hash_password(password), active=True)
            cat = Cat(name="Gato de teste de segurança", sex="female", published=False)
            db.add_all([admin, cat]); db.commit(); db.refresh(admin); db.refresh(cat)
            admin_id, cat_id = admin.id, cat.id
        with TestClient(app) as client:
            check(client.get("/api/v1/admin/cats"), 401)
            login = check(client.post("/api/v1/admin/session", json={"email": email, "password": password}), 200).json()
            headers = {"Authorization": f"Bearer {login['token']}"}
            check(client.get("/api/v1/admin/cats", headers=headers), 200)
            check(client.post(f"/api/v1/admin/cats/{cat_id}/photos/upload", headers=headers,
                              files={"file": ("bad.jpg", b"not an image", "image/jpeg")}), 422)
            image = Image.new("RGB", (12, 12), "#cc8833")
            buffer = io.BytesIO(); image.save(buffer, format="PNG")
            photo = check(client.post(f"/api/v1/admin/cats/{cat_id}/photos/upload", headers=headers,
                                      files={"file": ("cat.png", buffer.getvalue(), "image/png")}, data={"alt_text": "Foto de teste"}), 201).json()
            photo_name = cat_name_from_url(photo["url"])
            check(client.get(photo["url"]), 404)
            admin_photo = f"/api/v1/admin/media/cats/{photo_name}"
            check(client.get(admin_photo), 401)
            check(client.get(admin_photo, headers=headers), 200)
            check(client.patch(f"/api/v1/admin/cats/{cat_id}", headers=headers, json={"published": True}), 200)
            check(client.get(photo["url"]), 200)
            check(client.patch(f"/api/v1/admin/cats/{cat_id}", headers=headers, json={"adoptionStatus": "available"}), 200)
            adoption_payload = {
                "catId": str(cat_id), "applicantName": "Pessoa Fictícia", "applicantPhone": "11999990000",
                "housingType": "apartment", "hasOtherAnimals": False,
                "adoptionReasons": "Teste de integração", "consentPrivacy": True,
            }
            adoption = check(client.post("/api/v1/adoption-applications", json=adoption_payload), 201).json()
            applications = check(client.get(f"/api/v1/admin/adoption-applications?catId={cat_id}", headers=headers), 200).json()
            application = next(item for item in applications["items"] if item["protocol"] == adoption["protocol"])
            assert application["applicantName"] == adoption_payload["applicantName"]
            assert application["answers"]["hasOtherAnimals"] is False
            changed = check(client.patch(f"/api/v1/admin/adoption-applications/{application['id']}/status", headers=headers,
                                         json={"status": "under_review"}), 200).json()
            assert changed["status"] == "under_review"
            payload = {"personEmail": "teste@example.invalid", "requestReason": "Teste fictício", "consentPrivacy": True}
            check(client.post("/api/v1/medication-requests/with-attachments", data={"payload_json": __import__("json").dumps({**payload, "consentPrivacy": False})}), 422)
            check(client.post("/api/v1/medication-requests/with-attachments", data={"payload_json": __import__("json").dumps(payload)},
                              files=[("files", ("receita.pdf", b"conteudo invalido", "application/pdf"))]), 422)
            receipt = check(client.post("/api/v1/medication-requests/with-attachments", data={"payload_json": __import__("json").dumps(payload)},
                                        files=[("files", ("receita.pdf", b"%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF", "application/pdf"))]), 201).json()
            assert receipt["attachmentCount"] == 1, receipt
            with SessionLocal() as db:
                request = db.scalar(select(MedicationRequest).where(MedicationRequest.protocol == receipt["protocol"]))
                assert request is not None
                request_id = request.id
                attachment = db.scalar(select(MedicationAttachment).where(MedicationAttachment.request_id == request_id))
                medicine_names.append(attachment.stored_name)
                attachment_id = attachment.id
            path = f"/api/v1/admin/medication-requests/{request_id}/attachments/{attachment_id}/download"
            check(client.get(path), 401)
            check(client.get(path, headers=headers), 200)
            settings.admin_reset_code = reset_code
            check(client.post("/api/v1/admin/password-reset", json={"email": email, "resetCode": "wrong", "newPassword": new_password}), 401)
            check(client.post("/api/v1/admin/password-reset", json={"email": email, "resetCode": reset_code, "newPassword": new_password}), 204)
            check(client.get("/api/v1/admin/cats", headers=headers), 401)
            check(client.post("/api/v1/admin/session", json={"email": email, "password": password}), 401)
            new_login = check(client.post("/api/v1/admin/session", json={"email": email, "password": new_password}), 200).json()
            new_headers = {"Authorization": f"Bearer {new_login['token']}"}
            check(client.delete("/api/v1/admin/session", headers=new_headers), 204)
            check(client.get("/api/v1/admin/cats", headers=new_headers), 401)
            check(client.post("/api/v1/admin/session", json={"email": email, "password": password}), 401)
            check(client.post("/api/v1/admin/session", json={"email": email, "password": password}), 401)
            check(client.post("/api/v1/admin/session", json={"email": email, "password": password}), 429)
        print("Security/upload smoke test passed: auth, rate limit, reset, photo, adoption, prescription, private download, logout")
    finally:
        settings.admin_reset_code = previous_reset_code
        with SessionLocal() as db:
            if request_id:
                row = db.get(MedicationRequest, request_id)
                if row: db.delete(row)
            if cat_id:
                row = db.get(Cat, cat_id)
                if row: db.delete(row)
            if admin_id:
                row = db.get(Admin, admin_id)
                if row: db.delete(row)
            db.commit()
        if photo_name: remove_file("cats", photo_name)
        for name in medicine_names: remove_file("medications", name)


if __name__ == "__main__":
    main()
