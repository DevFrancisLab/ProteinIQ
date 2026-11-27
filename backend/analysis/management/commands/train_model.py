from django.core.management.base import BaseCommand, CommandError

from analysis import services
from research.models import ResearchDataset


class Command(BaseCommand):
    help = "Train the choice model on a dataset and make it the active model."

    def add_arguments(self, parser):
        parser.add_argument("dataset_id", type=int)

    def handle(self, *args, dataset_id, **opts):
        dataset = ResearchDataset.objects.filter(pk=dataset_id).first()
        if dataset is None:
            raise CommandError(f"Dataset {dataset_id} not found.")
        try:
            mv = services.train(dataset)
        except services.NotReady as exc:
            failed = [c["message"] for c in exc.readiness["checks"] if not c["passed"]]
            raise CommandError("Not ready: " + "; ".join(failed))
        m = mv.evaluation["metrics"]
        self.stdout.write(self.style.SUCCESS(f"Active model {mv.version} on {dataset.name} ({dataset.data_type})"))
        self.stdout.write(f"Split: {mv.evaluation['split']}")
        for name, vals in m.items():
            self.stdout.write(f"  {name}: " + ", ".join(f"{k}={v:.4f}" for k, v in vals.items()))
