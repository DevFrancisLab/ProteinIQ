import csv
import io

import pytest
from django.core.management import call_command
from rest_framework.test import APIClient

from ml_engine.synthetic import generate_responses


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
