import csv
import io

from django.core.management.base import BaseCommand, CommandError

from ml_engine.synthetic import ASSUMED_ASC_NONE, ASSUMED_COEFFICIENTS, TASTE_SD, generate_responses
from research import importer
from research.models import ResearchDataset


class Command(BaseCommand):
    help = "Create a clearly labelled SYNTHETIC development dataset through the normal CSV importer."

    def add_arguments(self, parser):
        parser.add_argument("--respondents", type=int, default=120)
        parser.add_argument("--seed", type=int, default=42)

    def handle(self, *args, respondents, seed, **opts):
        name = f"SYNTHETIC soy mince v1 (seed {seed}, n={respondents})"
        if ResearchDataset.objects.filter(name=name).exists():
            raise CommandError(f"Dataset {name!r} already exists. Nothing was changed.")
        rows = generate_responses(n_respondents=respondents, seed=seed)
        buf = io.StringIO()
        writer = csv.DictWriter(buf, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
        result = importer.validate(importer.read_csv(buf.getvalue().encode()))
        if result.errors:
            raise CommandError(f"Generated data failed validation: {result.errors[:3]}")
        dataset = importer.commit(
            result, name=name, data_type=ResearchDataset.DataType.SYNTHETIC,
            source=f"ml_engine.synthetic seed {seed}",
            collection_method="Simulated from assumed coefficients. Not consumer research.",
            metadata={"assumed_coefficients": ASSUMED_COEFFICIENTS, "assumed_asc_none": ASSUMED_ASC_NONE,
                      "taste_sd": TASTE_SD, "seed": seed},
        )
        self.stdout.write(self.style.SUCCESS(
            f"Created dataset {dataset.id}: {dataset.name} ({dataset.n_respondents} respondents, "
            f"{dataset.n_tasks} tasks, data_type=synthetic)"
        ))
