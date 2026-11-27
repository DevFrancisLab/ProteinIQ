import pytest

from products.models import ProductConcept

pytestmark = pytest.mark.django_db

A = {"name": "Tomato fine 500g", "flavour": "tomato_onion", "texture": "fine", "pack_size_g": 500,
     "price_kes": 600, "prep_time_min": 15}
B = {"name": "Plain coarse 250g", "flavour": "plain", "texture": "coarse", "pack_size_g": 250,
     "price_kes": 225, "prep_time_min": 10}
C = {"name": "Pilau coarse 500g", "flavour": "pilau_spice", "texture": "coarse", "pack_size_g": 500,
     "price_kes": 750, "prep_time_min": 12}


def test_health(client, db):
    body = client.get("/api/v1/health/").json()
    assert body["status"] == "ok" and body["database"] == "ok" and body["active_model"] is None


def test_compare_without_model_is_409(client, db):
    assert client.post("/api/v1/analysis/compare/", {"concepts": [A, B]}, format="json").status_code == 409
    assert client.get("/api/v1/analysis/model/").status_code == 404


def test_train_endpoint_and_model_metadata(client, synthetic_dataset):
    r = client.post("/api/v1/analysis/train/", {"dataset_id": synthetic_dataset.id}, format="json")
    assert r.status_code == 201, r.json()
    m = client.get("/api/v1/analysis/model/").json()
    assert m["model_type"] == "L2-regularised conditional logit"
    assert m["data_source"]["data_type"] == "synthetic"
    assert m["data_source"]["n_respondents"] == 120
    split = m["evaluation"]["split"]
    assert split["train_respondents"] + split["test_respondents"] == 120
    assert {"clogit", "binary_logistic_comparison", "baseline_uniform", "baseline_frequency"} <= set(
        m["evaluation"]["metrics"])
    assert abs(sum(a["importance_pct"] for a in m["attribute_importance"]) - 100) < 1e-6
    assert m["price_sensitivity"]["available"] is True
    assert m["untested_attributes"] == ["prep_time_min"]
    assert any("SYNTHETIC" in c for c in m["caveats"])
    assert client.get("/api/v1/health/").json()["active_model"] == m["model_version"]


def test_train_rejects_unready_dataset(client, db):
    from research.models import ResearchDataset

    ds = ResearchDataset.objects.create(name="tiny", data_type="real", source="s", validation_status="valid")
    r = client.post("/api/v1/analysis/train/", {"dataset_id": ds.id}, format="json")
    assert r.status_code == 400 and r.json()["training_readiness"]["ready"] is False


@pytest.mark.parametrize("concepts", [[A, B], [A, B, C]])
def test_compare_probabilities_normalised(client, trained_model, concepts):
    r = client.post("/api/v1/analysis/compare/", {"concepts": concepts}, format="json")
    assert r.status_code == 201, r.json()
    body = r.json()
    total = sum(x["choice_probability"] for x in body["results"]) + body["none_probability"]
    assert abs(total - 1.0) < 1e-6
    for res in body["results"]:
        assert abs(sum(c["utility"] for c in res["contributions"]) + res["constant"] - res["utility"]) < 1e-6
        assert len(res["price_sensitivity"]) == 7
    assert body["data_source"]["data_type"] == "synthetic"
    assert body["model_version"] == trained_model.version
    assert body["recommendation"]["rule"] == "synthetic_data"
    assert any("not a sales forecast" in c for c in body["caveats"])
    assert body["untested_attributes"] == ["prep_time_min"]


def test_compare_with_saved_concepts_and_history(client, trained_model, idea):
    c1 = ProductConcept.objects.create(product_idea=idea, **A)
    c2 = ProductConcept.objects.create(product_idea=idea, **B)
    r = client.post("/api/v1/analysis/compare/",
                    {"product_idea": idea.id, "concepts": [{"concept_id": c1.id}, {"concept_id": c2.id}]},
                    format="json")
    assert r.status_code == 201, r.json()
    run_id = r.json()["analysis_id"]
    hist = client.get(f"/api/v1/analysis/history/?product_idea={idea.id}").json()
    assert hist["count"] == 1
    item = hist["results"][0]
    assert item["analysis_id"] == run_id and item["concept_names"] == [A["name"], B["name"]]
    assert item["data_type"] == "synthetic"
    detail = client.get(f"/api/v1/analysis/history/{run_id}/").json()
    assert detail["results"][0]["concept_id"] == c1.id
    # Deleting the concepts keeps the stored analysis.
    c1.delete()
    c2.delete()
    assert client.get(f"/api/v1/analysis/history/{run_id}/").status_code == 200


def test_prep_time_does_not_change_estimate(client, trained_model):
    r1 = client.post("/api/v1/analysis/compare/", {"concepts": [A, B]}, format="json").json()
    r2 = client.post("/api/v1/analysis/compare/", {"concepts": [{**A, "prep_time_min": 90}, B]},
                     format="json").json()
    assert r1["results"][0]["choice_probability"] == pytest.approx(r2["results"][0]["choice_probability"], abs=1e-12)


@pytest.mark.parametrize("payload, check", [
    ({"concepts": [A]}, lambda e: "concepts" in e),
    ({"concepts": [A, B, C, A]}, lambda e: "concepts" in e),
    ({"concepts": [A, {**B, "flavour": "beef"}]}, lambda e: "flavour" in e["concepts"]["1"]),
    ({"concepts": [A, {"name": "x"}]}, lambda e: "texture" in e["concepts"]["1"]),
    ({"concepts": [A, {"concept_id": 99999}]}, lambda e: "concept_id" in e["concepts"]["1"]),
    # 250 g at KES 450 is KES 180 per 100 g, outside the tested 90-150 range.
    ({"concepts": [A, {**B, "price_kes": 450}]}, lambda e: "price_kes" in e["concepts"]["1"]),
])
def test_compare_validation(client, trained_model, payload, check):
    r = client.post("/api/v1/analysis/compare/", payload, format="json")
    assert r.status_code == 400
    assert check(r.json()["errors"]), r.json()


def test_analysis_history_ordering(client, trained_model):
    client.post("/api/v1/analysis/compare/", {"concepts": [A, B]}, format="json")
    client.post("/api/v1/analysis/compare/", {"concepts": [B, C]}, format="json")
    results = client.get("/api/v1/analysis/history/").json()["results"]
    assert [r["concept_names"][0] for r in results] == [B["name"], A["name"]]
