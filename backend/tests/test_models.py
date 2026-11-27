import pytest
from django.db import IntegrityError, transaction

from products.models import ProductConcept, ProductIdea
from research.models import ChoiceTask, ConsumerResponse, ResearchDataset

pytestmark = pytest.mark.django_db


def test_concept_price_per_100g(idea):
    c = ProductConcept.objects.create(product_idea=idea, name="A", flavour="plain", texture="fine",
                                      pack_size_g=500, price_kes=600, prep_time_min=15)
    assert c.price_per_100g_kes == 120.0


@pytest.mark.parametrize("kwargs", [
    {"pack_size_g": 300},
    {"price_kes": 10},
    {"prep_time_min": 0},
])
def test_concept_db_constraints(idea, kwargs):
    base = dict(product_idea=idea, name="A", flavour="plain", texture="fine", pack_size_g=250,
                price_kes=300, prep_time_min=10)
    with pytest.raises(IntegrityError), transaction.atomic():
        ProductConcept.objects.create(**{**base, **kwargs})


def test_idea_status_constraint():
    with pytest.raises(IntegrityError), transaction.atomic():
        ProductIdea.objects.create(name="X", main_ingredient="soy", status="unknown")


def test_published_dataset_requires_citation():
    with pytest.raises(IntegrityError), transaction.atomic():
        ResearchDataset.objects.create(name="P", data_type="published", source="paper", validation_status="valid")


def test_unique_respondent_and_none_consistency():
    ds = ResearchDataset.objects.create(name="R", data_type="real", source="s", validation_status="valid")
    r = ConsumerResponse.objects.create(dataset=ds, respondent_code="R1", block=1, source_row=2)
    with pytest.raises(IntegrityError), transaction.atomic():
        ConsumerResponse.objects.create(dataset=ds, respondent_code="R1", block=2, source_row=3)
    with pytest.raises(IntegrityError), transaction.atomic():
        ChoiceTask.objects.create(response=r, task_number=1, alternatives=[], selected="A", is_none=True)
    ChoiceTask.objects.create(response=r, task_number=1, alternatives=[], selected="none", is_none=True)
    with pytest.raises(IntegrityError), transaction.atomic():
        ChoiceTask.objects.create(response=r, task_number=1, alternatives=[], selected="B", is_none=False)


def test_only_one_active_model(trained_model):
    from analysis.models import ModelVersion

    with pytest.raises(IntegrityError), transaction.atomic():
        ModelVersion.objects.create(version="other", model_type="x", dataset=trained_model.dataset,
                                    artifact={}, evaluation={}, data_hash="h", trained_at=trained_model.trained_at,
                                    is_active=True)
