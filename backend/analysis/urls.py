from django.urls import path

from . import views

urlpatterns = [
    path("train/", views.train, name="analysis-train"),
    path("model/", views.model, name="analysis-model"),
    path("compare/", views.compare, name="analysis-compare"),
    path("simulate/", views.simulate, name="analysis-simulate"),
    path("segments/", views.segments, name="analysis-segments"),
    path("bootstrap/", views.bootstrap, name="analysis-bootstrap"),
    path("dashboard/", views.dashboard, name="analysis-dashboard"),
    path("agent/", views.agent, name="analysis-agent"),
    path("history/", views.HistoryList.as_view(), name="analysis-history"),
    path("history/<int:pk>/", views.history_detail, name="analysis-history-detail"),
]
