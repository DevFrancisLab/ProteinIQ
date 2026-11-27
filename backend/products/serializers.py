from rest_framework import serializers

from .models import ProductConcept, ProductIdea


class ProductConceptSerializer(serializers.ModelSerializer):
    price_per_100g_kes = serializers.FloatField(read_only=True)

    class Meta:
        model = ProductConcept
        fields = ["id", "product_idea", "name", "flavour", "texture", "pack_size_g", "price_kes",
                  "prep_time_min", "price_per_100g_kes", "created_at"]
        read_only_fields = ["id", "created_at"]

    def validate_name(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Concept name is required.")
        return value


class ProductIdeaSerializer(serializers.ModelSerializer):
    concept_count = serializers.IntegerField(read_only=True)

    class Meta:
        model = ProductIdea
        fields = ["id", "name", "category", "main_ingredient", "intended_use", "target_consumer",
                  "status", "image_url", "concept_count", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_name(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Product name is required.")
        return value

    def validate_main_ingredient(self, value: str) -> str:
        value = value.strip()
        if not value:
            raise serializers.ValidationError("Main ingredient is required.")
        return value


class ProductIdeaDetailSerializer(ProductIdeaSerializer):
    concepts = ProductConceptSerializer(many=True, read_only=True)

    class Meta(ProductIdeaSerializer.Meta):
        fields = ProductIdeaSerializer.Meta.fields + ["concepts"]
