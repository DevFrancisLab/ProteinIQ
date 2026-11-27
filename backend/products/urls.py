from rest_framework.routers import SimpleRouter

from .views import ProductConceptViewSet, ProductIdeaViewSet

router = SimpleRouter()
router.register("products", ProductIdeaViewSet, basename="product")
router.register("concepts", ProductConceptViewSet, basename="concept")

urlpatterns = router.urls
