from django.db.models import Count, Sum
from rest_framework import generics, serializers, status
from rest_framework.decorators import api_view, parser_classes, permission_classes, throttle_classes
from rest_framework.exceptions import ValidationError
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response

from config.throttles import ImportThrottle, ResearchUnlocked, WriteThrottle

from . import importer
from .models import ConsumerResponse, ResearchDataset
from .services import level_counts, training_readiness


class DatasetSerializer(serializers.ModelSerializer):
    class Meta:
        model = ResearchDataset
        fields = ["id", "name", "data_type", "source", "source_citation", "design_version",
                  "collection_method", "imported_at", "n_respondents", "n_tasks", "validation_status",
                  "metadata"]


class ImportFormSerializer(serializers.Serializer):
    file = serializers.FileField()
    name = serializers.CharField(max_length=160)
    data_type = serializers.ChoiceField(choices=ResearchDataset.DataType.choices)
    source = serializers.CharField(max_length=300)
    source_citation = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    collection_method = serializers.CharField(max_length=200, required=False, allow_blank=True, default="")
    design_version = serializers.ChoiceField(choices=["soy_mince_v1"], required=False, default="soy_mince_v1")
    commit = serializers.BooleanField(required=False, default=False)
    allow_partial = serializers.BooleanField(required=False, default=False)

    def validate_name(self, value):
        value = value.strip()
        if ResearchDataset.objects.filter(name=value).exists():
            raise serializers.ValidationError("A dataset with this name already exists.")
        return value

    def validate(self, attrs):
        if attrs["data_type"] == "published" and not attrs.get("source_citation", "").strip():
            raise serializers.ValidationError({"source_citation": ["Published data needs a citation with year."]})
        return attrs


class ResponseSerializer(serializers.ModelSerializer):
    n_tasks = serializers.IntegerField(read_only=True)
    dataset_id = serializers.IntegerField(read_only=True)
    data_type = serializers.CharField(source="dataset.data_type", read_only=True)

    class Meta:
        model = ConsumerResponse
        fields = ["id", "respondent_code", "block", "age_band", "region", "meat_frequency", "n_tasks",
                  "dataset_id", "data_type"]


def _active_model():
    from analysis.models import ModelVersion

    return ModelVersion.objects.filter(is_active=True).select_related("dataset").first()


@api_view(["GET"])
def summary(request):
    datasets = list(ResearchDataset.objects.all())
    mv = _active_model()
    focus = mv.dataset if mv else (datasets[0] if datasets else None)
    agg = ResearchDataset.objects.aggregate(respondents=Sum("n_respondents"), tasks=Sum("n_tasks"))
    coverage = {"respondents_all_datasets": agg["respondents"] or 0, "tasks_all_datasets": agg["tasks"] or 0}
    if focus:
        n = focus.n_tasks
        n_none = focus.responses.filter(tasks__is_none=True).count()
        coverage.update({"dataset_id": focus.id, "respondents": focus.n_respondents, "tasks": n,
                         "none_rate": (n_none / n) if n else None, "levels": level_counts(focus)})
    by_type = {t: sum(d.n_respondents for d in datasets if d.data_type == t) for t, _ in ResearchDataset.DataType.choices}
    return Response({
        "datasets": DatasetSerializer(datasets, many=True).data,
        "respondents_by_type": by_type,
        "coverage": coverage,
        "training_readiness": training_readiness(focus),
        "active_model": None if mv is None else {
            "version": mv.version, "dataset_id": mv.dataset_id, "data_type": mv.dataset.data_type,
            "trained_at": mv.trained_at,
        },
    })


@api_view(["POST"])
@parser_classes([MultiPartParser, FormParser])
@permission_classes([ResearchUnlocked])
@throttle_classes([WriteThrottle, ImportThrottle])
def import_csv(request):
    form = ImportFormSerializer(data=request.data)
    form.is_valid(raise_exception=True)
    d = form.validated_data
    try:
        df = importer.read_csv(d["file"].read())
        result = importer.validate(df)
    except importer.FileValidationError as exc:
        return Response({"errors": {"file": [exc.message]}}, status=exc.status)

    body = {
        "committed": False, "dataset_id": None, "rows_read": result.rows_read,
        "valid": len(result.valid_rows), "rejected": result.rejected,
        "errors": result.errors, "warnings": result.warnings,
        "dropped_columns": result.dropped_columns, "ignored_columns": result.ignored_columns,
        "coverage": result.coverage(), "preview": result.preview, "data_type": d["data_type"],
    }
    if not d["commit"]:
        return Response(body)
    if not result.valid_rows:
        return Response({**body, "detail": "No valid rows to import."}, status=400)
    if result.errors and not d["allow_partial"]:
        return Response({**body, "detail": "Some rows have errors. Fix them, or import valid rows only "
                                           "with allow_partial=true."}, status=400)
    dataset = importer.commit(result, name=d["name"], data_type=d["data_type"], source=d["source"],
                              source_citation=d["source_citation"], design_version=d["design_version"],
                              collection_method=d["collection_method"])
    return Response({**body, "committed": True, "dataset_id": dataset.id}, status=201)


class ResponseList(generics.ListAPIView):
    serializer_class = ResponseSerializer

    def get_queryset(self):
        qs = ConsumerResponse.objects.select_related("dataset").annotate(n_tasks=Count("tasks")).order_by("id")
        ds = self.request.query_params.get("dataset")
        if ds:
            if not ds.isdigit():
                raise ValidationError({"dataset": ["Must be a dataset id."]})
            qs = qs.filter(dataset_id=int(ds))
        return qs


class DatasetList(generics.ListAPIView):
    queryset = ResearchDataset.objects.all()
    serializer_class = DatasetSerializer


class DatasetDetail(generics.RetrieveDestroyAPIView):
    permission_classes = [ResearchUnlocked]
    queryset = ResearchDataset.objects.all()
    serializer_class = DatasetSerializer

    def destroy(self, request, *args, **kwargs):
        dataset = self.get_object()
        if request.query_params.get("confirm") != "true":
            return Response({"detail": f"Deleting removes {dataset.n_respondents} responses. "
                                       "Repeat with ?confirm=true."}, status=status.HTTP_400_BAD_REQUEST)
        if dataset.models.exists():
            return Response({"detail": "A trained model uses this dataset. It cannot be deleted."},
                            status=status.HTTP_409_CONFLICT)
        dataset.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
