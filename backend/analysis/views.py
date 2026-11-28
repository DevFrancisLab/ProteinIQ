from rest_framework import generics, serializers, status
from rest_framework.decorators import api_view, permission_classes, throttle_classes
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from ml_engine.features import price_per_100g, validate_alternative
from products.models import ProductConcept, ProductIdea
from research.models import ResearchDataset

from config.throttles import (
    BootstrapThrottle,
    CompareThrottle,
    DashboardThrottle,
    ResearchUnlocked,
    SimulationThrottle,
    TrainThrottle,
    WriteThrottle,
)

from . import services
from .insights import build_insight_evidence
from .models import AnalysisRun, ModelVersion
from ml_engine.bedrock_agent import LLMConfigurationError, LLMProviderError, llm_recommendation
from ml_engine.digital_twin import market_simulation, segment_choice_profiles
from ml_engine.digital_twin import bootstrap_choice_shares
from ml_engine.knowledge_base import retrieve
from research.services import data_source, task_records
from research.models import ChoiceTask, ConsumerResponse

MODEL_FIELD_TO_INPUT = {"price_per_100g_kes": "price_kes"}


class InlineConceptSerializer(serializers.Serializer):
    concept_id = serializers.IntegerField(required=False)
    name = serializers.CharField(max_length=120, required=False)
    flavour = serializers.ChoiceField(choices=ProductConcept.Flavour.choices, required=False)
    texture = serializers.ChoiceField(choices=ProductConcept.Texture.choices, required=False)
    pack_size_g = serializers.ChoiceField(choices=[250, 500], required=False)
    price_kes = serializers.IntegerField(min_value=50, max_value=2000, required=False)
    prep_time_min = serializers.IntegerField(min_value=1, max_value=120, required=False)

    def validate(self, attrs):
        if "concept_id" in attrs:
            try:
                c = ProductConcept.objects.get(pk=attrs["concept_id"])
            except ProductConcept.DoesNotExist:
                raise serializers.ValidationError({"concept_id": ["Concept not found."]})
            attrs = {"concept_id": c.id, "name": c.name, "flavour": c.flavour, "texture": c.texture,
                     "pack_size_g": c.pack_size_g, "price_kes": c.price_kes, "prep_time_min": c.prep_time_min,
                     "_instance": c}
        else:
            missing = [f for f in ("name", "flavour", "texture", "pack_size_g", "price_kes", "prep_time_min")
                       if f not in attrs]
            if missing:
                raise serializers.ValidationError({f: ["This field is required."] for f in missing})
            attrs["concept_id"] = None
        attrs["pack_size_g"] = int(attrs["pack_size_g"])
        attrs["price_per_100g_kes"] = price_per_100g(attrs["price_kes"], attrs["pack_size_g"])
        return attrs


class CompareSerializer(serializers.Serializer):
    product_idea = serializers.PrimaryKeyRelatedField(queryset=ProductIdea.objects.all(), required=False,
                                                      allow_null=True)
    concepts = InlineConceptSerializer(many=True)

    def validate_concepts(self, value):
        if not 2 <= len(value) <= 3:
            raise serializers.ValidationError("Compare 2 or 3 concepts.")
        return value


class TrainSerializer(serializers.Serializer):
    dataset_id = serializers.PrimaryKeyRelatedField(queryset=ResearchDataset.objects.all())


@api_view(["POST"])
@permission_classes([ResearchUnlocked])
@throttle_classes([WriteThrottle, TrainThrottle])
def train(request):
    ser = TrainSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    dataset = ser.validated_data["dataset_id"]
    try:
        mv = services.train(dataset)
    except services.NotReady as exc:
        return Response({"errors": {"dataset_id": ["Dataset is not ready for training."]},
                         "training_readiness": exc.readiness}, status=400)
    _, trained = services.active_model()
    return Response(services.model_summary(mv, trained), status=201)


@api_view(["GET"])
def model(request):
    try:
        mv, trained = services.active_model()
    except services.NoActiveModel:
        return Response({"detail": "No trained model"}, status=404)
    return Response(services.model_summary(mv, trained))


@api_view(["POST"])
@throttle_classes([CompareThrottle])
def compare(request):
    ser = CompareSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    try:
        mv, trained = services.active_model()
    except services.NoActiveModel:
        return Response({"detail": "No trained model. Train a model in Consumer Research first."}, status=409)

    concepts = ser.validated_data["concepts"]
    concept_errors = {}
    for i, c in enumerate(concepts):
        errs = validate_alternative(trained.spec, c)
        if errs:
            concept_errors[str(i)] = {MODEL_FIELD_TO_INPUT.get(k, k): [v] for k, v in errs.items()}
    if concept_errors:
        raise ValidationError({"concepts": concept_errors})

    saved = [c.pop("_instance") for c in concepts if "_instance" in c]
    run = services.compare(concepts, product_idea=ser.validated_data.get("product_idea"), saved_concepts=saved)
    return Response({"analysis_id": run.id, "created_at": run.created_at, **run.prediction_output},
                    status=status.HTTP_201_CREATED)


class HistoryItemSerializer(serializers.ModelSerializer):
    analysis_id = serializers.IntegerField(source="id")
    model_version = serializers.CharField(source="model_version.version")
    concept_names = serializers.SerializerMethodField()
    top_concept = serializers.SerializerMethodField()
    top_probability = serializers.SerializerMethodField()

    class Meta:
        model = AnalysisRun
        fields = ["analysis_id", "created_at", "product_idea", "model_version", "data_type", "concept_names",
                  "top_concept", "top_probability"]

    def _top(self, obj):
        return max(obj.prediction_output["results"], key=lambda r: r["choice_probability"])

    def get_concept_names(self, obj):
        return [c["name"] for c in obj.concept_snapshot]

    def get_top_concept(self, obj):
        return self._top(obj)["name"]

    def get_top_probability(self, obj):
        return self._top(obj)["choice_probability"]


class HistoryList(generics.ListAPIView):
    serializer_class = HistoryItemSerializer

    def get_queryset(self):
        qs = AnalysisRun.objects.select_related("model_version")
        idea = self.request.query_params.get("product_idea")
        if idea:
            if not idea.isdigit():
                raise ValidationError({"product_idea": ["Must be a product id."]})
            qs = qs.filter(product_idea_id=int(idea))
        return qs


@api_view(["GET"])
def history_detail(request, pk: int):
    run = AnalysisRun.objects.filter(pk=pk).first()
    if run is None:
        return Response({"detail": "Analysis not found."}, status=404)
    return Response({"analysis_id": run.id, "created_at": run.created_at, **run.prediction_output})


class SimulationSerializer(serializers.Serializer):
    concepts = InlineConceptSerializer(many=True)
    n_sims = serializers.IntegerField(min_value=100, max_value=10000, default=1000)
    coefficient_uncertainty = serializers.FloatField(min_value=0.0, max_value=1.0, default=0.10)
    seed = serializers.IntegerField(min_value=0, max_value=2147483647, default=42)

    def validate_concepts(self, value):
        if not 2 <= len(value) <= 3:
            raise serializers.ValidationError("Compare 2 or 3 concepts.")
        return value


@api_view(["POST"])
@throttle_classes([SimulationThrottle])
def simulate(request):
    ser = SimulationSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    try:
        mv, trained = services.active_model()
    except services.NoActiveModel:
        return Response({"detail": "No trained model."}, status=409)

    concepts = ser.validated_data["concepts"]
    for i, concept in enumerate(concepts):
        errs = validate_alternative(trained.spec, concept)
        if errs:
            raise ValidationError({"concepts": {
                str(i): {MODEL_FIELD_TO_INPUT.get(k, k): [v] for k, v in errs.items()}
            }})
    alternatives = [{k: c[k] for k in ("flavour", "texture", "pack_size_g", "price_per_100g_kes")}
                    for c in concepts]
    simulation = market_simulation(
        trained.params,
        trained.spec,
        alternatives,
        n_sims=ser.validated_data["n_sims"],
        coefficient_uncertainty=ser.validated_data["coefficient_uncertainty"],
        seed=ser.validated_data["seed"],
    )
    results = []
    for index, name_summary in enumerate(simulation["shares"]):
        if index < len(concepts):
            name = concepts[index].get("name") or f"Concept {index + 1}"
        else:
            name = "none"
        results.append({
            "name": name,
            "mean_share": name_summary.mean_share,
            "lower_95": name_summary.lower_share,
            "upper_95": name_summary.upper_share,
        })
    return Response({
        "model_version": mv.version,
        "method": "coefficient perturbation sensitivity",
        "n_sims": ser.validated_data["n_sims"],
        "coefficient_uncertainty": ser.validated_data["coefficient_uncertainty"],
        "caveat": "Approximate sensitivity, not a Bayesian posterior or real market forecast.",
        "results": results,
        "data_source": data_source(mv.dataset),
    })


class SegmentSerializer(serializers.Serializer):
    k = serializers.IntegerField(min_value=2, max_value=6, default=3)
    seed = serializers.IntegerField(min_value=0, max_value=2147483647, default=42)


@api_view(["POST"])
@throttle_classes([SimulationThrottle])
def segments(request):
    ser = SegmentSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    try:
        mv, trained = services.active_model()
    except services.NoActiveModel:
        return Response({"detail": "No trained model."}, status=409)
    try:
        result = segment_choice_profiles(
            task_records(mv.dataset),
            trained.spec,
            k=ser.validated_data["k"],
            seed=ser.validated_data["seed"],
        )
    except ValueError as exc:
        raise ValidationError({"k": [str(exc)]})
    return Response({
        "model_version": mv.version,
        "data_source": data_source(mv.dataset),
        "caveat": "Descriptive choice clusters, not real consumer demographic segments.",
        **result,
    })


class BootstrapSerializer(serializers.Serializer):
    concepts = InlineConceptSerializer(many=True)
    n_bootstrap = serializers.IntegerField(min_value=100, max_value=500, default=200)
    seed = serializers.IntegerField(min_value=0, max_value=2147483647, default=42)

    def validate_concepts(self, value):
        if not 2 <= len(value) <= 3:
            raise serializers.ValidationError("Compare 2 or 3 concepts.")
        return value


@api_view(["POST"])
@throttle_classes([BootstrapThrottle])
def bootstrap(request):
    ser = BootstrapSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    try:
        mv, trained = services.active_model()
    except services.NoActiveModel:
        return Response({"detail": "No trained model."}, status=409)

    concepts = ser.validated_data["concepts"]
    alternatives = []
    for i, concept in enumerate(concepts):
        errs = validate_alternative(trained.spec, concept)
        if errs:
            raise ValidationError({"concepts": {
                str(i): {MODEL_FIELD_TO_INPUT.get(k, k): [v] for k, v in errs.items()}
            }})
        alternatives.append({
            "name": concept.get("name") or f"Concept {i + 1}",
            "flavour": concept["flavour"],
            "texture": concept["texture"],
            "pack_size_g": concept["pack_size_g"],
            "price_per_100g_kes": concept["price_per_100g_kes"],
        })
    result = bootstrap_choice_shares(
        task_records(mv.dataset),
        trained.spec,
        alternatives,
        n_bootstrap=ser.validated_data["n_bootstrap"],
        seed=ser.validated_data["seed"],
    )
    return Response({
        "model_version": mv.version,
        "data_source": data_source(mv.dataset),
        "caveat": "Respondent bootstrap resamples complete respondents, but remains dependent on the synthetic or survey dataset.",
        **result,
    })


@api_view(["GET"])
@throttle_classes([DashboardThrottle])
def dashboard(request):
    active = services.active_model()[0] if ModelVersion.objects.filter(is_active=True).exists() else None
    datasets = ResearchDataset.objects.count()
    respondents = ConsumerResponse.objects.count()
    tasks = ChoiceTask.objects.count()
    runs = AnalysisRun.objects.count()
    return Response({
        "datasets": datasets,
        "respondents": respondents,
        "choice_tasks": tasks,
        "analysis_runs": runs,
        "active_model": active.version if active else None,
        "synthetic_runs": AnalysisRun.objects.filter(data_type="synthetic").count(),
        "real_runs": AnalysisRun.objects.filter(data_type="real").count(),
    })


class AgentSerializer(serializers.Serializer):
    query = serializers.CharField(max_length=500)


@api_view(["POST"])
@throttle_classes([SimulationThrottle])
def agent(request):
    ser = AgentSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    evidence, evidence_sources = build_insight_evidence()
    retrieved = retrieve(ser.validated_data["query"])
    try:
        answer = llm_recommendation(ser.validated_data["query"], evidence, retrieved)
    except LLMConfigurationError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
    except LLMProviderError as exc:
        return Response({"detail": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)
    answer["sources"] = list(dict.fromkeys(answer["sources"] + evidence_sources))
    return Response(answer)
