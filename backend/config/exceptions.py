from rest_framework.exceptions import ValidationError
from rest_framework.views import exception_handler


def api_exception_handler(exc, context):
    """Wrap validation errors as {"errors": {...}} per docs/API_CONTRACT.md."""
    response = exception_handler(exc, context)
    if response is None:
        return None
    if isinstance(exc, ValidationError):
        data = response.data
        if isinstance(data, list):
            data = {"non_field": data}
        response.data = {"errors": data}
    return response
