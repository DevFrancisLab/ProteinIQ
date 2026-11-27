from django.db.models import Count, Q
from rest_framework import viewsets

from .models import ProductConcept, ProductIdea
from .serializers import ProductConceptSerializer, ProductIdeaDetailSerializer, ProductIdeaSerializer


class ProductIdeaViewSet(viewsets.ModelViewSet):
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        qs = ProductIdea.objects.annotate(concept_count=Count("concepts")).order_by("-updated_at", "-id")
        status = self.request.query_params.get("status")
        if status:
            qs = qs.filter(status=status)
        q = self.request.query_params.get("q")
        if q:
            qs = qs.filter(Q(name__icontains=q) | Q(main_ingredient__icontains=q) | Q(intended_use__icontains=q))
        return qs.prefetch_related("concepts")

    def get_serializer_class(self):
        return ProductIdeaDetailSerializer if self.action == "retrieve" else ProductIdeaSerializer


class ProductConceptViewSet(viewsets.ModelViewSet):
    serializer_class = ProductConceptSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    def get_queryset(self):
        qs = ProductConcept.objects.all()
        idea = self.request.query_params.get("product_idea")
        if idea:
            if not idea.isdigit():
                return qs.none()
            qs = qs.filter(product_idea_id=int(idea))
        return qs
