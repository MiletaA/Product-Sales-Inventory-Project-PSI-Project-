from django.urls import path
from . import api

app_name = 'psi'

urlpatterns = [
    path('api/dashboard/', api.dashboard_api, name='dashboard_api'),
    path('api/stores/', api.store_list_api, name='store_list_api'),
    path('api/companies/', api.company_list_api, name='company_list_api'),
    path('api/product/<str:ean>/', api.product_detail_api, name='product_detail_api'),
    path('api/store/<int:store_id>/', api.store_detail_api, name='store_detail_api'),
    path('api/comparison/<int:report_id1>/<int:report_id2>/', api.week_comparison_api, name='week_comparison_api'),
    path('api/search/', api.search_api, name='search_api'),
        path('api/upload/', api.upload_xml_report_api, name='upload_xml_report_api'),
    path('api/report/<int:report_id>/', api.report_detail_api, name='report_detail_api'),
]
