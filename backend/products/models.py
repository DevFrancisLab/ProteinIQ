from django.core.validators import MaxValueValidator, MinValueValidator
from django.db import models
from django.db.models import Q


class ProductIdea(models.Model):
    class Status(models.TextChoices):
        IDEA = "idea", "Idea"
        CONCEPT_TESTING = "concept_testing", "Concept testing"
        PROTOTYPE = "prototype", "Prototype"
        PILOT = "pilot", "Pilot"
        LAUNCHED = "launched", "Launched"
        ARCHIVED = "archived", "Archived"

    name = models.CharField(max_length=120)
    category = models.CharField(max_length=80, default="meat_alternative")
    main_ingredient = models.CharField(max_length=120)
    intended_use = models.CharField(max_length=200, blank=True)
    target_consumer = models.CharField(max_length=200, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.IDEA)
    image_url = models.URLField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]
        constraints = [
            models.CheckConstraint(condition=~Q(name=""), name="productidea_name_not_empty"),
            models.CheckConstraint(
                condition=Q(status__in=["idea", "concept_testing", "prototype", "pilot", "launched", "archived"]),
                name="productidea_status_valid",
            ),
        ]

    def __str__(self) -> str:
        return self.name


class ProductConcept(models.Model):
    class Flavour(models.TextChoices):
        PLAIN = "plain", "Plain"
        TOMATO_ONION = "tomato_onion", "Tomato and onion"
        PILAU_SPICE = "pilau_spice", "Pilau spice"

    class Texture(models.TextChoices):
        FINE = "fine", "Fine"
        COARSE = "coarse", "Coarse"

    PACK_SIZES = [(250, "250 g"), (500, "500 g")]

    product_idea = models.ForeignKey(ProductIdea, on_delete=models.CASCADE, related_name="concepts")
    name = models.CharField(max_length=120)
    flavour = models.CharField(max_length=20, choices=Flavour.choices)
    texture = models.CharField(max_length=20, choices=Texture.choices)
    pack_size_g = models.PositiveIntegerField(choices=PACK_SIZES)
    price_kes = models.PositiveIntegerField(validators=[MinValueValidator(50), MaxValueValidator(2000)])
    prep_time_min = models.PositiveIntegerField(validators=[MinValueValidator(1), MaxValueValidator(120)])
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["created_at", "id"]
        constraints = [
            models.CheckConstraint(condition=Q(price_kes__gte=50, price_kes__lte=2000), name="concept_price_range"),
            models.CheckConstraint(condition=Q(prep_time_min__gte=1, prep_time_min__lte=120), name="concept_prep_range"),
            models.CheckConstraint(condition=Q(pack_size_g__in=[250, 500]), name="concept_pack_size_valid"),
        ]

    @property
    def price_per_100g_kes(self) -> float:
        return self.price_kes * 100.0 / self.pack_size_g

    def __str__(self) -> str:
        return self.name
