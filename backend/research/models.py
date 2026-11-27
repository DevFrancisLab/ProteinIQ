from django.db import models
from django.db.models import Q


class ResearchDataset(models.Model):
    class DataType(models.TextChoices):
        REAL = "real", "Measured consumer responses"
        SYNTHETIC = "synthetic", "Synthetic development data"
        PUBLISHED = "published", "Published research"

    class ValidationStatus(models.TextChoices):
        VALID = "valid", "Valid"
        VALID_WITH_WARNINGS = "valid_with_warnings", "Valid with warnings"
        PARTIAL = "partial", "Partially imported"

    name = models.CharField(max_length=160, unique=True)
    data_type = models.CharField(max_length=12, choices=DataType.choices)
    source = models.CharField(max_length=300)
    source_citation = models.CharField(max_length=500, blank=True)
    design_version = models.CharField(max_length=40, default="soy_mince_v1")
    collection_method = models.CharField(max_length=200, blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    imported_at = models.DateTimeField(auto_now_add=True)
    n_respondents = models.PositiveIntegerField(default=0)
    n_tasks = models.PositiveIntegerField(default=0)
    validation_status = models.CharField(max_length=24, choices=ValidationStatus.choices)

    class Meta:
        ordering = ["-imported_at"]
        constraints = [
            models.CheckConstraint(
                condition=Q(data_type__in=["real", "synthetic", "published"]), name="dataset_type_valid"
            ),
            models.CheckConstraint(
                condition=~Q(data_type="published") | ~Q(source_citation=""),
                name="published_dataset_requires_citation",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.data_type})"


class ConsumerResponse(models.Model):
    """One anonymous respondent. No names, emails or phone numbers are stored."""

    dataset = models.ForeignKey(ResearchDataset, on_delete=models.CASCADE, related_name="responses")
    respondent_code = models.CharField(max_length=60)
    block = models.PositiveSmallIntegerField()
    age_band = models.CharField(max_length=8, blank=True)
    region = models.CharField(max_length=60, blank=True)
    meat_frequency = models.CharField(max_length=10, blank=True)
    source_row = models.PositiveIntegerField(help_text="Row number in the imported CSV (header is row 1).")

    class Meta:
        ordering = ["id"]
        constraints = [
            models.UniqueConstraint(fields=["dataset", "respondent_code"], name="unique_respondent_per_dataset"),
        ]


class ChoiceTask(models.Model):
    class Selection(models.TextChoices):
        A = "A", "Option A"
        B = "B", "Option B"
        NONE = "none", "None of these"

    response = models.ForeignKey(ConsumerResponse, on_delete=models.CASCADE, related_name="tasks")
    task_number = models.PositiveSmallIntegerField()
    alternatives = models.JSONField(help_text="List of presented alternatives in order A, B.")
    selected = models.CharField(max_length=4, choices=Selection.choices)
    is_none = models.BooleanField()

    class Meta:
        ordering = ["response_id", "task_number"]
        constraints = [
            models.UniqueConstraint(fields=["response", "task_number"], name="unique_task_per_response"),
            models.CheckConstraint(
                condition=(Q(selected="none", is_none=True) | (Q(selected__in=["A", "B"]) & Q(is_none=False))),
                name="choicetask_none_consistent",
            ),
        ]
