import io

import pytest
from django.core.management import call_command

from analysis.models import ModelVersion
from research.models import ResearchDataset

pytestmark = pytest.mark.django_db

A = {"name": "A", "flavour": "plain", "texture": "fine", "pack_size_g": 250, "price_kes": 300, "prep_time_min": 5}
B = {"name": "B", "flavour": "tomato_onion", "texture": "coarse", "pack_size_g": 500, "price_kes": 600, "prep_time_min": 5}


def test_demo_lock_blocks_training_import_and_dataset_delete(client, trained_model, settings):
    settings.DEMO_LOCK_RESEARCH = True
    ds = trained_model.dataset_id
    assert client.post("/api/v1/analysis/train/", {"dataset_id": ds}, format="json").status_code == 403
    assert client.post("/api/v1/research/import/", {}, format="multipart").status_code == 403
    assert client.delete(f"/api/v1/research/datasets/{ds}/?confirm=true").status_code == 403
    # Reads and the judge flow still work.
    assert client.get("/api/v1/research/summary/").status_code == 200
    assert client.get(f"/api/v1/research/datasets/{ds}/").status_code == 200
    assert client.post("/api/v1/analysis/compare/", {"concepts": [A, B]}, format="json").status_code == 201
    assert ModelVersion.objects.count() == 1 and ResearchDataset.objects.count() == 1


def test_compare_is_throttled(client, trained_model, settings):
    settings.REST_FRAMEWORK = {**settings.REST_FRAMEWORK,
                               "DEFAULT_THROTTLE_RATES": {**settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"], "compare": "3/minute"}}
    from rest_framework.throttling import SimpleRateThrottle

    SimpleRateThrottle.THROTTLE_RATES = settings.REST_FRAMEWORK["DEFAULT_THROTTLE_RATES"]
    try:
        codes = [client.post("/api/v1/analysis/compare/", {"concepts": [A, B]}, format="json").status_code for _ in range(4)]
    finally:
        from rest_framework.settings import api_settings

        SimpleRateThrottle.THROTTLE_RATES = api_settings.DEFAULT_THROTTLE_RATES
    assert codes == [201, 201, 201, 429]


def test_writes_throttled_but_reads_not(client, settings):
    from rest_framework.throttling import SimpleRateThrottle

    old = SimpleRateThrottle.THROTTLE_RATES
    SimpleRateThrottle.THROTTLE_RATES = {**old, "writes": "2/hour"}
    try:
        idea = {"name": "X", "main_ingredient": "soy"}
        codes = [client.post("/api/v1/products/", idea, format="json").status_code for _ in range(3)]
        reads = [client.get("/api/v1/products/").status_code for _ in range(5)]
    finally:
        SimpleRateThrottle.THROTTLE_RATES = old
    assert codes == [201, 201, 429]
    assert reads == [200] * 5


def test_bootstrap_demo_is_idempotent(db):
    call_command("bootstrap_demo", stdout=io.StringIO())
    mv = ModelVersion.objects.get(is_active=True)
    assert mv.dataset.data_type == "synthetic" and "SYNTHETIC" in mv.dataset.name
    assert "Not consumer research" in mv.dataset.collection_method
    call_command("bootstrap_demo", stdout=io.StringIO())
    assert ModelVersion.objects.count() == 1 and ResearchDataset.objects.count() == 1


def test_bootstrap_demo_leaves_existing_model_and_data_alone(trained_model, idea):
    """With an active model present, the seed changes nothing (no deletes, no overwrites, no duplicates)."""
    from products.models import ProductIdea

    before = (ModelVersion.objects.get().pk, ModelVersion.objects.get().artifact, ResearchDataset.objects.count(),
              ProductIdea.objects.count())
    out = io.StringIO()
    call_command("bootstrap_demo", stdout=out)
    after = (ModelVersion.objects.get().pk, ModelVersion.objects.get().artifact, ResearchDataset.objects.count(),
             ProductIdea.objects.count())
    assert before == after and "Nothing to do" in out.getvalue()


def test_bootstrap_demo_reuses_existing_synthetic_dataset(synthetic_dataset):
    """Dataset present but no model (e.g. an interrupted seed): train on it, don't create a second dataset."""
    call_command("bootstrap_demo", stdout=io.StringIO())
    assert ResearchDataset.objects.count() == 1
    assert ModelVersion.objects.get(is_active=True).dataset_id == synthetic_dataset.id


def _api_views():
    from django.urls import URLPattern, URLResolver, get_resolver

    def walk(patterns, prefix=""):
        for p in patterns:
            if isinstance(p, URLResolver):
                yield from walk(p.url_patterns, prefix + str(p.pattern).replace("^", ""))
            elif isinstance(p, URLPattern):
                yield (prefix + str(p.pattern)).replace("^", "").replace("$", ""), p.callback

    return list(walk(get_resolver().url_patterns))


def test_every_write_route_is_throttled():
    """Guard for future routes: anything accepting POST/PATCH/PUT/DELETE must have at least one throttle."""
    unprotected = []
    for route, cb in _api_views():
        cls = getattr(cb, "cls", None)
        if cls is None or not route.startswith("api/"):
            continue
        actions = getattr(cb, "actions", None)
        methods = {m.upper() for m in actions} if actions else {m.upper() for m in cls.http_method_names}
        if methods & {"POST", "PATCH", "PUT", "DELETE"} and not cls.throttle_classes:
            unprotected.append(route)
    assert unprotected == []


@pytest.mark.parametrize("route, scope", [
    ("api/v1/analysis/simulate/", "simulation"), ("api/v1/analysis/segments/", "simulation"),
    ("api/v1/analysis/agent/", "simulation"), ("api/v1/analysis/bootstrap/", "bootstrap"),
    ("api/v1/analysis/dashboard/", "dashboard"), ("api/v1/analysis/compare/", "compare"),
    ("api/v1/analysis/train/", "train"), ("api/v1/research/import/", "import"),
    ("api/v1/products/", "writes"), ("api/v1/concepts/", "writes"),
])
def test_routes_use_their_throttle_scope(route, scope):
    cb = dict(_api_views())[route]
    assert scope in {getattr(t, "scope", None) for t in cb.cls.throttle_classes}


def test_bootstrap_endpoint_is_throttled(client, trained_model):
    from rest_framework.throttling import SimpleRateThrottle

    old = SimpleRateThrottle.THROTTLE_RATES
    SimpleRateThrottle.THROTTLE_RATES = {**old, "bootstrap": "1/hour"}
    try:
        body = {"concepts": [A, B], "n_bootstrap": 100}
        codes = [client.post("/api/v1/analysis/bootstrap/", body, format="json").status_code for _ in range(2)]
    finally:
        SimpleRateThrottle.THROTTLE_RATES = old
    assert codes[0] != 429 and codes[1] == 429


def test_test_database_is_local():
    """The conftest guard ran; this run uses a throwaway local test database."""
    from django.db import connection

    assert connection.settings_dict["HOST"] in {"localhost", "127.0.0.1", "::1", ""}
    assert connection.settings_dict["NAME"].startswith(("test_", "file:memorydb_"))

