from django.contrib import admin
from .models import Company, Store, Brand, Category, Product, WeeklyReport, SalesData

@admin.register(Company)
class CompanyAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)

@admin.register(Store)
class StoreAdmin(admin.ModelAdmin):
    list_display = ('name', 'company', 'address')
    search_fields = ('name', 'address', 'company__name')
    list_filter = ('company',)

@admin.register(Brand)
class BrandAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)

@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name',)
    search_fields = ('name',)

@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'ean', 'sku', 'brand', 'category')
    search_fields = ('name', 'ean', 'sku')
    list_filter = ('brand', 'category')

@admin.register(WeeklyReport)
class WeeklyReportAdmin(admin.ModelAdmin):
    list_display = ('store', 'week_number', 'year')
    list_filter = ('store', 'year', 'week_number')
    search_fields = ('store__name',)

@admin.register(SalesData)
class SalesDataAdmin(admin.ModelAdmin):
    list_display = ('report', 'product', 'quantity_sold', 'total_revenue')
    list_filter = ('report__store', 'product__brand', 'product__category')
    search_fields = ('product__name', 'report__store__name')
