from django.db import models
from django.contrib.auth.models import User
from django.db.models.signals import post_save
from django.dispatch import receiver

class Company(models.Model):
    name = models.CharField(max_length=255, unique=True)

    def __str__(self):
        return self.name

class Store(models.Model):
    company = models.ForeignKey(Company, on_delete=models.CASCADE, related_name='stores')
    name = models.CharField(max_length=255)
    address = models.CharField(max_length=255)

    class Meta:
        unique_together = ('company', 'name', 'address')

    def __str__(self):
        return f"{self.company.name} - {self.name}"

class Brand(models.Model):
    name = models.CharField(max_length=255, unique=True)

    def __str__(self):
        return self.name

class Category(models.Model):
    name = models.CharField(max_length=255, unique=True)

    def __str__(self):
        return self.name

class Product(models.Model):
    ean = models.CharField(max_length=13, unique=True)
    sku = models.CharField(max_length=50, unique=True, null=True, blank=True)
    name = models.CharField(max_length=255)
    brand = models.ForeignKey(Brand, on_delete=models.SET_NULL, null=True, blank=True)
    category = models.ForeignKey(Category, on_delete=models.SET_NULL, null=True, blank=True)

    def __str__(self):
        return self.name

class WeeklyReport(models.Model):
    store = models.ForeignKey(Store, on_delete=models.CASCADE, related_name='reports')
    week_number = models.PositiveIntegerField()
    year = models.PositiveIntegerField()

    class Meta:
        unique_together = ('store', 'week_number', 'year')

    def __str__(self):
        return f"Report for {self.store.name} - Week {self.week_number}, {self.year}"

class SalesData(models.Model):
    report = models.ForeignKey(WeeklyReport, on_delete=models.CASCADE, related_name='sales_data')
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    quantity_sold = models.PositiveIntegerField()
    total_revenue = models.DecimalField(max_digits=10, decimal_places=2)

    class Meta:
        unique_together = ('report', 'product')

    def __str__(self):
        return f"{self.product.name} sold in {self.report}"
