import io

from django.core.management import call_command
from django.core.management.base import BaseCommand

from analysis.models import ModelVersion
from research.models import ResearchDataset


class Command(BaseCommand):
    help = (
        "Idempotent demo setup: if no model is active, create the labelled SYNTHETIC dataset (seed 42, n=120) "
        "and train on it. Never deletes or changes existing data."
    )

    def handle(self, *args, **opts):
        active = ModelVersion.objects.filter(is_active=True).first()
        if active:
            self.stdout.write(f"Active model {active.version} already present. Nothing to do.")
            return
        ds = ResearchDataset.objects.filter(data_type="synthetic", name__startswith="SYNTHETIC soy mince v1 (seed 42").first()
        if ds is None:
            call_command("generate_synthetic_dataset", "--respondents", "120", "--seed", "42", stdout=io.StringIO())
            ds = ResearchDataset.objects.get(name__startswith="SYNTHETIC soy mince v1 (seed 42")
        call_command("train_model", str(ds.id), stdout=self.stdout)
