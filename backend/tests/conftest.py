import csv
import io

import os
from urllib.parse import urlparse

import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from ml_engine.synthetic import generate_responses


def pytest_configure(config):
    """Refuse to run tests against a non-local database server (pytest-django creates test_<db> there)."""
    host = urlparse(os.environ.get("DATABASE_URL", "")).hostname or ""
    if host not in {"localhost", "127.0.0.1", "::1", ""} and os.environ.get("ALLOW_REMOTE_TEST_DB") != "1":
        raise pytest.UsageError(f"Tests must use a local database, not {host!r}. Never run tests against production.")


@pytest.fixture(autouse=True)
def _reset_throttles():
    """Throttle counters live in the cache; start every test from zero."""
    from django.core.cache import cache

    cache.clear()
    yield
    cache.clear()


@pytest.fixture
def client():
    return APIClient()


@pytest.fixture
def synthetic_dataset(db):
    from research.models import ResearchDataset

    call_command("generate_synthetic_dataset", "--respondents", "120", "--seed", "42", stdout=io.StringIO())
    return ResearchDataset.objects.get()


@pytest.fixture
def trained_model(synthetic_dataset):
    from analysis import services

    return services.train(synthetic_dataset)


@pytest.fixture
def idea(db):
    from products.models import ProductIdea

    return ProductIdea.objects.create(name="Soy mince classic", main_ingredient="soy protein",
                                      intended_use="Sukuma and stew", target_consumer="Urban households")


def rows_to_csv(rows, fieldnames=None) -> bytes:
    buf = io.StringIO()
    writer = csv.DictWriter(buf, fieldnames=fieldnames or list(rows[0]))
    writer.writeheader()
    writer.writerows(rows)
    return buf.getvalue().encode()


@pytest.fixture
def valid_rows():
    return generate_responses(n_respondents=40, seed=9)
