from django.urls import include, path

from .views import health

urlpatterns = [
    path("api/v1/health/", health, name="health"),
    path("api/v1/", include("products.urls")),
    path("api/v1/research/", include("research.urls")),
    path("api/v1/analysis/", include("analysis.urls")),
]
