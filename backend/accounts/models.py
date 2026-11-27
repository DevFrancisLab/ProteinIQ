from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """Custom user model, set up front so auth can be added later without a migration rewrite.

    The local MVP has no login (approved decision 3).
    """
