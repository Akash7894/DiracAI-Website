from rest_framework_simplejwt.views import TokenObtainPairView

from account.serializers import AdminTokenObtainPairSerializer


class AdminTokenObtainPairView(TokenObtainPairView):
    serializer_class = AdminTokenObtainPairSerializer

    def post(self, request, *args, **kwargs):
        request._request.employee_auth_event = ("login", None)
        return super().post(request, *args, **kwargs)
