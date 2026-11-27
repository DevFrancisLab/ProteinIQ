from django.urls import path

from . import views

urlpatterns = [
    path("summary/", views.summary, name="research-summary"),
    path("import/", views.import_csv, name="research-import"),
    path("responses/", views.ResponseList.as_view(), name="research-responses"),
    path("datasets/", views.DatasetList.as_view(), name="research-datasets"),
    path("datasets/<int:pk>/", views.DatasetDetail.as_view(), name="research-dataset-detail"),
]
