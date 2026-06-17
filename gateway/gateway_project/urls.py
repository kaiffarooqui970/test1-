from django.urls import include, path

from health.views import health

urlpatterns = [
    path("health", health, name="health"),
    path("api/", include("api.urls")),
]
