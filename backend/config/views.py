from django.db import connection
from rest_framework.decorators import api_view
from rest_framework.response import Response

import ml_engine


@api_view(["GET"])
def health(request):
    from analysis.models import ModelVersion

    db_ok = True
    active = None
    try:
        with connection.cursor() as cur:
            cur.execute("SELECT 1")
        mv = ModelVersion.objects.filter(is_active=True).only("version").first()
        active = mv.version if mv else None
    except Exception:  # noqa: BLE001 - report any DB failure as unhealthy
        db_ok = False
    body = {
        "status": "ok" if db_ok else "error",
        "database": "ok" if db_ok else "error",
        "active_model": active,
        "version": ml_engine.__version__,
    }
    return Response(body, status=200 if db_ok else 503)

