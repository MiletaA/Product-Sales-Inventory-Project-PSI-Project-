from django.http import JsonResponse
from django.db.models import Sum, Count, F, ExpressionWrapper, fields, Value, Q
from django.db.models.functions import Coalesce
from django.shortcuts import get_object_or_404
from .models import Product, SalesData, WeeklyReport, Store, Company, Brand, Category
from django.views.decorators.csrf import csrf_exempt
from .models import WeeklyReport, SalesData
import xml.etree.ElementTree as ET
from decimal import Decimal, InvalidOperation
from django.db import transaction
from .utils import process_xml_file


def dashboard_api(request):
    # --- Filtering Logic ---
    company_id = request.GET.get('company')
    store_id = request.GET.get('store')
    year = request.GET.get('year')

    # Base querysets
    sales_data_qs = SalesData.objects.all()
    reports_qs = WeeklyReport.objects.all()

    if company_id:
        reports_qs = reports_qs.filter(store__company_id=company_id)
        sales_data_qs = sales_data_qs.filter(report__store__company_id=company_id)

    if store_id:
        reports_qs = reports_qs.filter(store_id=store_id)
        sales_data_qs = sales_data_qs.filter(report__store_id=store_id)

    if year:
        reports_qs = reports_qs.filter(year=year)
        sales_data_qs = sales_data_qs.filter(report__year=year)

    # --- KPIs ---
    total_revenue_val = sales_data_qs.aggregate(total=Sum('total_revenue'))['total'] or 0
    total_quantity_sold = sales_data_qs.aggregate(total=Sum('quantity_sold'))['total'] or 0
    store_count = reports_qs.values('store_id').distinct().count()
    product_count = sales_data_qs.values('product_id').distinct().count()

    kpis = {
        'total_revenue': total_revenue_val,
        'total_quantity_sold': total_quantity_sold,
        'store_count': store_count,
        'product_count': product_count,
    }

    # --- Top 10 Products ---
    top_products = list(sales_data_qs.values('product__name', 'product__ean').annotate(
        total_sold=Sum('quantity_sold')
    ).order_by('-total_sold')[:10])

    # --- Sales by Store (with sorting) ---
    sort_by = request.GET.get('sort_by', 'total_revenue')
    sort_order = request.GET.get('sort_order', 'desc')
    order_prefix = '-' if sort_order == 'desc' else ''

    sales_by_store_qs = reports_qs.values('store_id', store_name=F('store__name')).annotate(
        company_name=Coalesce('store__company__name', Value('N/A')),
        total_revenue=Sum('sales_data__total_revenue'),
        total_quantity=Sum('sales_data__quantity_sold')
    ).filter(total_revenue__isnull=False)

    # Whitelist and map sort fields to prevent injection and errors
    sort_map = {
        'company': 'company_name',
        'store': 'store_name',
        'revenue': 'total_revenue',
        'quantity': 'total_quantity',
    }
    # Default sort field if the provided one is invalid
    sort_field = sort_map.get(sort_by, 'total_revenue')

    sales_by_store = sales_by_store_qs.order_by(f'{order_prefix}{sort_field}')

    # --- Chart Data ---
    weekly_data = reports_qs.values('year', 'week_number').annotate(
        total_revenue=Sum('sales_data__total_revenue'),
        total_quantity=Sum('sales_data__quantity_sold')
    ).order_by('year', 'week_number')

    weekly_performance = {
        'labels': [f"W{r['week_number']} {r['year']}" for r in weekly_data],
        'revenue': [float(r['total_revenue']) if r['total_revenue'] else 0 for r in weekly_data],
        'quantity': [int(r['total_quantity']) if r['total_quantity'] else 0 for r in weekly_data],
    }

    sales_by_category = sales_data_qs.values('product__category__name').annotate(
        total_revenue=Sum('total_revenue')
    ).order_by('-total_revenue')[:10]

    revenue_by_category = {
        'labels': [item['product__category__name'] for item in sales_by_category],
        'values': [float(item['total_revenue']) for item in sales_by_category],
    }

    # --- Filter Options ---
    companies = list(Company.objects.all().order_by('name').values('id', 'name'))
    all_stores = list(Store.objects.order_by(F('company__name').asc(nulls_last=True), 'name').values('id', 'name', 'company_id'))
    years = list(WeeklyReport.objects.values_list('year', flat=True).distinct().order_by('-year'))

    data = {
        'kpis': kpis,
        'top_products': top_products,
        'sales_by_store': list(sales_by_store),
        'weekly_performance': weekly_performance,
        'revenue_by_category': revenue_by_category,
        'filters': {
            'companies': companies,
            'stores': all_stores,
            'years': years,
        }
    }
    return JsonResponse(data)

def store_list_api(request):
    stores = Store.objects.select_related('company').annotate(
        total_revenue=Coalesce(Sum('reports__sales_data__total_revenue'), 0.0, output_field=fields.DecimalField()),
        total_quantity_sold=Coalesce(Sum('reports__sales_data__quantity_sold'), 0, output_field=fields.IntegerField())
    ).order_by(
        F('company__name').asc(nulls_last=True),
        'name'
    )

    stores_data = [{
        'id': store.id,
        'name': store.name,
        'company_name': store.company.name if store.company else '',
        'total_revenue': store.total_revenue,
        'total_quantity_sold': store.total_quantity_sold
    } for store in stores]

    return JsonResponse({'stores': stores_data})

def company_list_api(request):
    companies = Company.objects.annotate(
        store_count=Count('stores')
    ).values('id', 'name', 'store_count').order_by('name')
    return JsonResponse({'companies': list(companies)})

def store_detail_api(request, store_id):
    store = get_object_or_404(Store, pk=store_id)
    reports = WeeklyReport.objects.filter(store=store).annotate(
        total_revenue=Coalesce(Sum('sales_data__total_revenue'), 0.0, output_field=fields.DecimalField()),
        total_quantity_sold=Coalesce(Sum('sales_data__quantity_sold'), 0, output_field=fields.IntegerField())
    ).order_by('-year', '-week_number')

    reports_data = list(reports.values(
        'id',
        'year',
        'week_number',
        'total_revenue',
        'total_quantity_sold'
    ))

    data = {
        'store': {
            'id': store.id,
            'name': store.name,
            'company_name': store.company.name if store.company else ''
        },
        'reports': reports_data
    }
    return JsonResponse(data)

def week_comparison_api(request, report_id1, report_id2):
    report1 = get_object_or_404(WeeklyReport, pk=report_id1)
    report2 = get_object_or_404(WeeklyReport, pk=report_id2)

    # Aggregate totals for each report to prevent AttributeError
    report1_totals = report1.sales_data.aggregate(
        total_revenue=Coalesce(Sum('total_revenue'), 0.0, output_field=fields.DecimalField()),
        total_quantity_sold=Coalesce(Sum('quantity_sold'), 0, output_field=fields.IntegerField())
    )
    report2_totals = report2.sales_data.aggregate(
        total_revenue=Coalesce(Sum('total_revenue'), 0.0, output_field=fields.DecimalField()),
        total_quantity_sold=Coalesce(Sum('quantity_sold'), 0, output_field=fields.IntegerField())
    )

    sales1 = SalesData.objects.filter(report=report1).select_related('product')
    sales2 = SalesData.objects.filter(report=report2).select_related('product')

    sales1_dict = {s.product.ean: s for s in sales1}
    sales2_dict = {s.product.ean: s for s in sales2}

    all_product_eans = set(sales1_dict.keys()).union(set(sales2_dict.keys()))
    
    # Fetch all relevant product objects in a single query
    product_dict = {p.ean: p for p in Product.objects.filter(ean__in=all_product_eans)}

    comparison_data = []
    for ean in sorted(list(all_product_eans)):
        product = product_dict.get(ean)
        if not product:
            continue

        sales1_data = sales1_dict.get(ean)
        sales2_data = sales2_dict.get(ean)

        comparison_data.append({
            'product': {
                'ean': product.ean,
                'name': product.name,
            },
            'sales1': {
                'quantity_sold': sales1_data.quantity_sold,
                'total_revenue': sales1_data.total_revenue,
            } if sales1_data else None,
            'sales2': {
                'quantity_sold': sales2_data.quantity_sold,
                'total_revenue': sales2_data.total_revenue,
            } if sales2_data else None,
        })

    data = {
        'report1': {
            'id': report1.id,
            'year': report1.year,
            'week_number': report1.week_number,
            'total_revenue': report1_totals['total_revenue'],
            'total_quantity_sold': report1_totals['total_quantity_sold'],
        },
        'report2': {
            'id': report2.id,
            'year': report2.year,
            'week_number': report2.week_number,
            'total_revenue': report2_totals['total_revenue'],
            'total_quantity_sold': report2_totals['total_quantity_sold'],
        },
        'store': {
            'id': report1.store.id,
            'name': report1.store.name,
            'company_name': report1.store.company.name,
        },
        'comparison_data': comparison_data,
    }
    return JsonResponse(data)

def search_api(request):
    query = request.GET.get('q', '')
    if not query:
        return JsonResponse({'results': []})

    sales_data = SalesData.objects.filter(
        Q(product__ean__icontains=query) |
        Q(product__name__icontains=query) |
        Q(product__brand__name__icontains=query) |
        Q(product__category__name__icontains=query) |
        Q(report__store__name__icontains=query) |
        Q(report__store__company__name__icontains=query)
    ).select_related(
        'report__store__company', 'product__brand', 'product__category'
    ).order_by('-report__year', '-report__week_number')[:50] # Limit results

    results = [
        {
            'report': {
                'store': {
                    'id': item.report.store.id,
                    'company': {
                        'name': item.report.store.company.name
                    },
                    'name': item.report.store.name,
                    'address': item.report.store.address
                },
                'week_number': item.report.week_number,
                'year': item.report.year
            },
            'product': {
                'ean': item.product.ean,
                'name': item.product.name,
                'brand': item.product.brand.name if item.product.brand else None,
                'category': item.product.category.name if item.product.category else None,
            },
            'quantity_sold': item.quantity_sold,
            'total_revenue': item.total_revenue
        }
        for item in sales_data
    ]
    return JsonResponse({'results': results})


def product_detail_api(request, ean):
    product = get_object_or_404(Product, ean=ean)
    sales_history = SalesData.objects.filter(product=product).order_by('report__year', 'report__week_number')

    total_sales = sales_history.aggregate(
        total_quantity=Sum('quantity_sold'),
        total_revenue=Sum('total_revenue')
    )

    # Prepare data for chart
    weekly_sales = sales_history.values('report__year', 'report__week_number').annotate(
        weekly_quantity=Sum('quantity_sold'),
        weekly_revenue=Sum('total_revenue')
    ).order_by('report__year', 'report__week_number')

    chart_data = {
        'labels': [f"W{s['report__week_number']} {s['report__year']}" for s in weekly_sales],
        'quantity': [s['weekly_quantity'] for s in weekly_sales],
        'revenue': [float(s['weekly_revenue']) for s in weekly_sales],
    }

    data = {
        'product': {
            'ean': product.ean,
            'name': product.name,
            'brand': product.brand.name if product.brand else None,
            'category': product.category.name if product.category else None,
        },
        'sales_history': list(sales_history.values(
            'report__year', 'report__week_number', 'report__store__name', 
            'quantity_sold', 'total_revenue'
        )),
        'total_sales': {
            'total_quantity': total_sales['total_quantity'] or 0,
            'total_revenue': float(total_sales['total_revenue'] or 0),
        },
        'chart_data': chart_data
    }
    return JsonResponse(data)

def report_detail_api(request, report_id):
    report = get_object_or_404(WeeklyReport, pk=report_id)
    sales_data = SalesData.objects.filter(report=report).select_related('product')

    sales_data_list = list(sales_data.values(
        'product__ean',
        'product__name',
        'quantity_sold',
        'total_revenue'
    ))

    data = {
        'report': {
            'id': report.id,
            'year': report.year,
            'week_number': report.week_number,
            'store': {
                'id': report.store.id,
                'name': report.store.name,
                'company_name': report.store.company.name
            }
        },
        'sales_data': sales_data_list
    }
    return JsonResponse(data)

@csrf_exempt
@transaction.atomic
def upload_xml_report_api(request):
    if request.method != 'POST':
        return JsonResponse({'error': 'Only POST method is allowed'}, status=405)

    if 'file' not in request.FILES:
        return JsonResponse({'error': 'No file provided'}, status=400)

    xml_file = request.FILES['file']

    try:
        # The file needs to be in a state where it can be read multiple times
        # if necessary, so we read it into memory.
        xml_file.seek(0)
        tree = ET.parse(xml_file)
        root = tree.getroot()

        store_name = root.find('store_name').text
        store_address = root.find('store_address').text
        week_number = int(root.find('week_number').text)
        year = int(root.find('year').text)

        company_name = root.find('company_name').text

        company, _ = Company.objects.get_or_create(name=company_name)

        store, _ = Store.objects.get_or_create(
            company=company,
            name=store_name,
            defaults={'address': store_address}
        )

        report, created = WeeklyReport.objects.get_or_create(
            store=store,
            week_number=week_number,
            year=year
        )

        if not created:
            return JsonResponse({'error': f'Report for {store_name} for week {week_number}/{year} has already been uploaded.'}, status=409)

        # Reset file pointer before passing to utility function
        xml_file.seek(0)
        success, error_message = process_xml_file(report, xml_file)

        if not success:
            raise Exception(error_message)

        return JsonResponse({'message': f'Report for {store_name} for week {week_number}/{year} processed successfully.'})

    except ET.ParseError as e:
        return JsonResponse({'error': f'XML Parse Error: {e}'}, status=400)
    except (AttributeError, ValueError) as e:
        return JsonResponse({'error': f'Invalid XML structure or data: {e}'}, status=400)
    except Exception as e:
        return JsonResponse({'error': f'An unexpected error occurred: {e}'}, status=500)