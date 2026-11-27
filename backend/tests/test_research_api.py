import pytest
from django.core.files.uploadedfile import SimpleUploadedFile

from research.models import ChoiceTask, ResearchDataset
from tests.conftest import rows_to_csv

pytestmark = pytest.mark.django_db


def upload(client, content: bytes, **fields):
    data = {"file": SimpleUploadedFile("responses.csv", content, content_type="text/csv"),
            "name": "Pilot wave 1", "data_type": "real", "source": "Google Form, Nairobi, Nov 2026",
            "collection_method": "Convenience sample", **fields}
    return client.post("/api/v1/research/import/", data, format="multipart")


def test_preview_does_not_write(client, valid_rows):
    r = upload(client, rows_to_csv(valid_rows))
    assert r.status_code == 200, r.json()
    body = r.json()
    assert body["committed"] is False and body["valid"] == 40 and body["rejected"] == 0
    assert len(body["preview"]) == 20
    assert ResearchDataset.objects.count() == 0


def test_commit_creates_dataset_and_tasks(client, valid_rows):
    r = upload(client, rows_to_csv(valid_rows), commit="true")
    assert r.status_code == 201, r.json()
    ds = ResearchDataset.objects.get(pk=r.json()["dataset_id"])
    assert ds.data_type == "real" and ds.n_respondents == 40 and ds.n_tasks == 320
    assert ChoiceTask.objects.filter(response__dataset=ds).count() == 320
    t = ChoiceTask.objects.filter(response__dataset=ds).first()
    assert len(t.alternatives) == 2 and "price_per_100g_kes" in t.alternatives[0]


def test_commit_with_errors_requires_allow_partial(client, valid_rows):
    rows = [dict(r) for r in valid_rows]
    rows[2]["task_5"] = ""
    r = upload(client, rows_to_csv(rows), commit="true")
    assert r.status_code == 400
    assert r.json()["errors"] == [{"row": 4, "column": "task_5", "message": "Missing value"}]
    assert ResearchDataset.objects.count() == 0
    r = upload(client, rows_to_csv(rows), commit="true", allow_partial="true")
    assert r.status_code == 201
    assert ResearchDataset.objects.get().validation_status == "partial"
    assert ResearchDataset.objects.get().n_respondents == 39


def test_import_requires_data_type_and_citation(client, valid_rows):
    content = rows_to_csv(valid_rows)
    r = upload(client, content, data_type="")
    assert r.status_code == 400 and "data_type" in r.json()["errors"]
    r = upload(client, content, data_type="published")
    assert r.status_code == 400 and "source_citation" in r.json()["errors"]


def test_file_level_error_is_400(client):
    r = upload(client, b"respondent_code,block\nR1,1\n")
    assert r.status_code == 400
    assert "Missing required columns" in r.json()["errors"]["file"][0]


def test_summary_responses_and_readiness(client, synthetic_dataset):
    body = client.get("/api/v1/research/summary/").json()
    assert body["datasets"][0]["data_type"] == "synthetic"
    assert "SYNTHETIC" in body["datasets"][0]["name"]
    assert body["respondents_by_type"] == {"real": 0, "synthetic": 120, "published": 0}
    assert body["training_readiness"]["ready"] is True
    assert body["active_model"] is None
    r = client.get(f"/api/v1/research/responses/?dataset={synthetic_dataset.id}").json()
    assert r["count"] == 120 and r["results"][0]["n_tasks"] == 8 and r["results"][0]["data_type"] == "synthetic"


def test_small_dataset_not_ready(client, valid_rows):
    upload(client, rows_to_csv(valid_rows[:10]), commit="true")
    readiness = client.get("/api/v1/research/summary/").json()["training_readiness"]
    assert readiness["ready"] is False
    failed = {c["name"] for c in readiness["checks"] if not c["passed"]}
    assert "min_respondents" in failed


def test_dataset_delete_requires_confirmation(client, valid_rows):
    ds_id = upload(client, rows_to_csv(valid_rows), commit="true").json()["dataset_id"]
    assert client.delete(f"/api/v1/research/datasets/{ds_id}/").status_code == 400
    assert client.delete(f"/api/v1/research/datasets/{ds_id}/?confirm=true").status_code == 204
    assert ResearchDataset.objects.count() == 0


def test_dataset_used_by_model_cannot_be_deleted(client, trained_model):
    r = client.delete(f"/api/v1/research/datasets/{trained_model.dataset_id}/?confirm=true")
    assert r.status_code == 409
