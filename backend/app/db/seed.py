"""Idempotent, fictitious data for the nine complete CRUD resources."""

from datetime import date, datetime, timezone
from uuid import UUID, uuid5

from sqlalchemy.orm import Session

from app.db.database import SessionLocal
from app.models.entities import (
    Campaign, Cat, CatHealthRecord, CatPhoto, GuideArticle, GuideCategory,
    Partner, PartnerSocial, Publication, InfoSection,
)
from app.models.enums import AdoptionStatus, CareStatus, PartnerCategory, PartnerSocialPlatform

SEED_NAMESPACE = UUID("88b29a58-21fb-44c8-96de-b7c0b48dc46c")


def stable_id(key: str) -> UUID:
    return uuid5(SEED_NAMESPACE, key)


def add_if_missing(db: Session, model: type, key: str, **values) -> None:
    """Leave existing records alone, including edits made in the admin UI."""
    record_id = stable_id(key)
    if db.get(model, record_id) is None:
        db.add(model(id=record_id, **values))


def seed_demo_data(db: Session) -> dict[str, int]:
    cats = [
        ("cat-demo-luna", "Luna", "female", 24, AdoptionStatus.AVAILABLE, CareStatus.HEALTHY,
         "Dócil, brincalhona e muito carinhosa.", "Luna adora carinho e procura um lar seguro.",
         ["Carinhosa", "Sociável", "Brincalhona"], "https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=900"),
        ("cat-demo-thor", "Thor", "male", 12, AdoptionStatus.AVAILABLE, CareStatus.TEMPORARY_HOME,
         "Curioso e sociável.", "Thor gosta de companhia e de explorar novos ambientes.",
         ["Curioso", "Sociável"], "https://images.unsplash.com/photo-1495360010541-f48722b34f7d?w=900"),
        ("cat-demo-mel", "Mel", "female", 8, AdoptionStatus.NOT_AVAILABLE, CareStatus.TREATMENT,
         "Em recuperação e muito tranquila.", "Mel está em tratamento e recebe cuidados da equipe.",
         ["Tranquila"], "https://images.unsplash.com/photo-1533738363-b7f9aef128ce?w=900"),
        ("cat-demo-bento", "Bento", "male", 18, AdoptionStatus.AVAILABLE, CareStatus.HEALTHY,
         "Companheiro e cheio de energia.", "Bento gosta de brincar e conhecer pessoas novas.",
         ["Brincalhão", "Companheiro"], "https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=900"),
    ]
    for index, (key, name, sex, months, adoption, care, short, description, traits, photo_url) in enumerate(cats):
        add_if_missing(
            db, Cat, key, name=name, sex=sex, approximate_age_months=months,
            short_description=short, description=description, adoption_status=adoption,
            care_status=care, castrated=index != 2, vaccinated=index != 2,
            traits=traits, published=True,
        )
    db.flush()
    for index, (key, name, *_rest) in enumerate(cats):
        add_if_missing(
            db, CatPhoto, f"{key}:cover", cat_id=stable_id(key), url=cats[index][-1],
            alt_text=f"Foto demonstrativa de {name}", position=0, is_cover=True,
        )
        add_if_missing(
            db, CatHealthRecord, f"{key}:health", cat_id=stable_id(key),
            record_type="acompanhamento", title=f"Acompanhamento de {name}",
            notes="Registro fictício para testar o CRUD de saúde.",
            occurred_on=date(2026, 11, index + 1),
        )

    partners = [
        ("partner-demo-veterinary", "Clínica Felina Exemplo", PartnerCategory.VETERINARY, PartnerSocialPlatform.WEBSITE),
        ("partner-demo-photography", "Fotografia Patinhas", PartnerCategory.PHOTOGRAPHY, PartnerSocialPlatform.INSTAGRAM),
        ("partner-demo-accounting", "Contabilidade Solidária", PartnerCategory.ACCOUNTING, PartnerSocialPlatform.WEBSITE),
        ("partner-demo-veterinary-2", "Cuidados Veterinários Demo", PartnerCategory.VETERINARY, PartnerSocialPlatform.FACEBOOK),
    ]
    for position, (key, name, category, _platform) in enumerate(partners):
        add_if_missing(
            db, Partner, key, name=name, category=category,
            description="Parceiro fictício criado para demonstrar o cadastro.",
            position=position, published=True,
        )
    db.flush()
    for key, _name, _category, platform in partners:
        add_if_missing(
            db, PartnerSocial, f"{key}:social:0", partner_id=stable_id(key),
            platform=platform, label="Contato demonstrativo", url=None, position=0,
        )

    campaigns = [
        ("campaign-demo-food", "Alimentação dos gatos", 500000, 125000),
        ("campaign-demo-vet", "Cuidados veterinários", 800000, 210000),
        ("campaign-demo-shelter", "Abrigo temporário", 600000, 90000),
        ("campaign-demo-medicine", "Medicamentos", 300000, 45000),
    ]
    for key, title, goal, raised in campaigns:
        add_if_missing(
            db, Campaign, key, title=title,
            description="Campanha fictícia para testes locais. Valores demonstrativos, sem arrecadação real.",
            goal_cents=goal, raised_cents=raised, pix_key=None, published=True,
        )

    guide = [
        ("guide-demo-welcome", "Primeiros cuidados", "primeiros-cuidados", "Preparando a chegada do gato", "preparando-a-chegada"),
        ("guide-demo-food", "Alimentação", "alimentacao", "Rotina de alimentação", "rotina-de-alimentacao"),
        ("guide-demo-health", "Saúde", "saude", "Consultas e prevenção", "consultas-e-prevencao"),
        ("guide-demo-behavior", "Comportamento", "comportamento", "Entendendo os sinais do gato", "entendendo-os-sinais"),
    ]
    for position, (key, category_name, category_slug, _title, _article_slug) in enumerate(guide):
        add_if_missing(
            db, GuideCategory, f"{key}:category", name=category_name,
            slug=category_slug, position=position, published=True,
        )
    db.flush()
    for key, _category_name, _category_slug, title, article_slug in guide:
        add_if_missing(
            db, GuideArticle, f"{key}:article", category_id=stable_id(f"{key}:category"),
            title=title, slug=article_slug,
            summary="Artigo fictício para testar a leitura e o cadastro do Guia.",
            body="Este conteúdo é apenas um exemplo de desenvolvimento e deve ser revisado antes da publicação real.",
            published=True, published_at=datetime.now(timezone.utc),
        )

    publications = [
        ("publication-demo-care", "Exemplo: mutirão de cuidados", "Esta publicação é fictícia. A equipe pode informar futuras ações de cuidado.", "published"),
        ("publication-demo-visits", "Exemplo: visitas para adoção", "Aviso demonstrativo sobre como conhecer os gatos e iniciar uma adoção responsável.", "published"),
        ("publication-demo-supplies", "Exemplo: itens necessários", "Conteúdo fictício sobre materiais de higiene e alimentação.", "published"),
        ("publication-demo-draft", "Exemplo: aviso em preparação", "Rascunho fictício visível apenas na administração.", "draft"),
    ]
    for key, title, body, publication_status in publications:
        add_if_missing(db, Publication, key, title=title, body=body, status=publication_status)

    info_sections = [
        ("help", "Como ajudar", "Conheça os gatos disponíveis para adoção responsável e acompanhe as campanhas de cuidado.",
         [{"label": "Ver gatos", "route": "Cats"}, {"label": "Ver campanhas", "route": "Campaigns"}]),
        ("about", "Sobre a Gatos da Corte", "Este aplicativo reúne informações sobre gatos, campanhas e conteúdos do Guia do Felino.", []),
        ("contact", "Contato", "Os canais oficiais de contato serão exibidos aqui quando forem confirmados pela ONG.", []),
        ("privacy", "Privacidade", "Texto provisório de privacidade para desenvolvimento. A política definitiva depende de revisão da ONG.", []),
    ]
    for position, (key, title, body, actions) in enumerate(info_sections):
        if db.get(InfoSection, key) is None:
            db.add(InfoSection(id=key, title=title, body=body, actions=actions, position=position, published=True))

    return {
        "gatos": 4, "fotos": 4, "registros de saúde": 4, "parceiros": 4,
        "campanhas": 4, "categorias do Guia": 4, "artigos do Guia": 4,
        "publicações": 4, "informações institucionais": 4,
    }


def main() -> None:
    with SessionLocal.begin() as db:
        counts = seed_demo_data(db)
    print("Seed concluído: " + ", ".join(f"{count} {name}" for name, count in counts.items()))


if __name__ == "__main__":
    main()
