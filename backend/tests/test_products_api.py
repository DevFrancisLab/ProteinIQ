import pytest

pytestmark = pytest.mark.django_db

IDEA = {"name": "Soy mince classic", "category": "meat_alternative", "main_ingredient": "soy protein",
        "intended_use": "Sukuma and stew", "target_consumer": "Urban households", "status": "idea"}


def concept(idea_id, **kw):
    return {"product_idea": idea_id, "name": "Tomato fine 500g", "flavour": "tomato_onion", "texture": "fine",
            "pack_size_g": 500, "price_kes": 600, "prep_time_min": 15, **kw}


def test_product_crud(client):
    r = client.post("/api/v1/products/", IDEA, format="json")
    assert r.status_code == 201, r.json()
    pid = r.json()["id"]
    assert client.get("/api/v1/products/").json()["count"] == 1
    r = client.patch(f"/api/v1/products/{pid}/", {"status": "concept_testing"}, format="json")
    assert r.status_code == 200 and r.json()["status"] == "concept_testing"
    assert client.get(f"/api/v1/products/{pid}/").json()["concepts"] == []
    assert client.delete(f"/api/v1/products/{pid}/").status_code == 204
    assert client.get(f"/api/v1/products/{pid}/").status_code == 404


def test_product_validation_errors(client):
    r = client.post("/api/v1/products/", {**IDEA, "name": "  ", "status": "bogus"}, format="json")
    assert r.status_code == 400
    errors = r.json()["errors"]
    assert "name" in errors and "status" in errors


def test_concept_crud_and_filter(client, idea):
    r = client.post("/api/v1/concepts/", concept(idea.id), format="json")
    assert r.status_code == 201, r.json()
    body = r.json()
    assert body["price_per_100g_kes"] == 120.0
    cid = body["id"]
    r = client.get(f"/api/v1/concepts/{cid}/")
    assert {k: r.json()[k] for k in ("flavour", "texture", "pack_size_g", "price_kes", "prep_time_min")} == \
        {"flavour": "tomato_onion", "texture": "fine", "pack_size_g": 500, "price_kes": 600, "prep_time_min": 15}
    assert client.get(f"/api/v1/concepts/?product_idea={idea.id}").json()["count"] == 1
    assert client.get("/api/v1/concepts/?product_idea=999").json()["count"] == 0
    assert client.patch(f"/api/v1/concepts/{cid}/", {"price_kes": 550}, format="json").json()["price_kes"] == 550
    assert client.get("/api/v1/products/").json()["results"][0]["concept_count"] == 1
    assert client.delete(f"/api/v1/concepts/{cid}/").status_code == 204


@pytest.mark.parametrize("bad", [{"flavour": "beef"}, {"pack_size_g": 300}, {"price_kes": 5},
                                 {"prep_time_min": 0}, {"name": ""}])
def test_concept_validation(client, idea, bad):
    r = client.post("/api/v1/concepts/", concept(idea.id, **bad), format="json")
    assert r.status_code == 400
    assert set(r.json()["errors"]) == set(bad)


def test_concept_requires_product_idea(client):
    r = client.post("/api/v1/concepts/", {k: v for k, v in concept(1).items() if k != "product_idea"}, format="json")
    assert r.status_code == 400 and "product_idea" in r.json()["errors"]


def test_deleting_idea_cascades_concepts(client, idea):
    client.post("/api/v1/concepts/", concept(idea.id), format="json")
    client.delete(f"/api/v1/products/{idea.id}/")
    assert client.get("/api/v1/concepts/").json()["count"] == 0
