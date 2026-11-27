from django.db import models
from django.db.models import Q


class ModelVersion(models.Model):
    """A trained choice model. Stored as JSON (no pickle)."""

    version = models.CharField(max_length=60, unique=True)
    model_type = models.CharField(max_length=80)
    dataset = models.ForeignKey("research.ResearchDataset", on_delete=models.PROTECT, related_name="models")
    artifact = models.JSONField(help_text="Encoder spec, coefficients and fit info from ml_engine.")
    evaluation = models.JSONField()
    data_hash = models.CharField(max_length=64)
    trained_at = models.DateTimeField()
    is_active = models.BooleanField(default=False)

    class Meta:
        ordering = ["-trained_at"]
        constraints = [
            models.UniqueConstraint(fields=["is_active"], condition=Q(is_active=True), name="one_active_model"),
        ]

    def __str__(self) -> str:
        return self.version


class AnalysisRun(models.Model):
    product_idea = models.ForeignKey(
        "products.ProductIdea", on_delete=models.SET_NULL, null=True, blank=True, related_name="analyses"
    )
    concepts = models.ManyToManyField("products.ProductConcept", blank=True, related_name="analyses")
    concept_snapshot = models.JSONField(help_text="Concept attributes as analysed, kept if concepts are deleted.")
    model_version = models.ForeignKey(ModelVersion, on_delete=models.PROTECT, related_name="analyses")
    prediction_output = models.JSONField()
    data_type = models.CharField(max_length=12)
    data_source = models.JSONField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at", "-id"]
