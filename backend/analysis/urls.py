from django.urls import path

from . import views

urlpatterns = [
    path("train/", views.train, name="analysis-train"),
    path("model/", views.model, name="analysis-model"),
    path("compare/", views.compare, name="analysis-compare"),
    path("history/", views.HistoryList.as_view(), name="analysis-history"),
    path("history/<int:pk>/", views.history_detail, name="analysis-history-detail"),
]
