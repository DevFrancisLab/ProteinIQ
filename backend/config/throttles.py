from django.conf import settings
from rest_framework.permissions import BasePermission
from rest_framework.throttling import AnonRateThrottle


class WriteThrottle(AnonRateThrottle):
    """Limit create/update/delete requests per client IP. Reads are not throttled."""

    scope = "writes"

    def allow_request(self, request, view):
        if request.method in ("GET", "HEAD", "OPTIONS"):
            return True
        return super().allow_request(request, view)


class ResearchUnlocked(BasePermission):
    """Blocks training, CSV import and dataset deletion when DEMO_LOCK_RESEARCH is on (public demo)."""

    message = "This action is disabled in the public demo. The demo uses a fixed, clearly labelled synthetic dataset."

    def has_permission(self, request, view):
        return not settings.DEMO_LOCK_RESEARCH or request.method in ("GET", "HEAD", "OPTIONS")


class CompareThrottle(AnonRateThrottle):
    scope = "compare"


class TrainThrottle(AnonRateThrottle):
    scope = "train"


class ImportThrottle(AnonRateThrottle):
    scope = "import"


class SimulationThrottle(AnonRateThrottle):
    """simulate, segments and agent: CPU-bound, no database writes."""

    scope = "simulation"


class BootstrapThrottle(AnonRateThrottle):
    """bootstrap refits the model up to 500 times per call: the most expensive route."""

    scope = "bootstrap"


class DashboardThrottle(AnonRateThrottle):
    scope = "dashboard"
