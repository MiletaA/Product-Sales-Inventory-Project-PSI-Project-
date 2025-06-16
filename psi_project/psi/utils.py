import xml.etree.ElementTree as ET
from decimal import Decimal
from .models import WeeklyReport, Product, SalesData, Brand, Category

def process_xml_file(report, xml_file):
    try:
        tree = ET.parse(xml_file)
        root = tree.getroot()

        # Clear any existing sales data for this report to prevent duplicates on re-processing
        SalesData.objects.filter(report=report).delete()

        for product_elem in root.findall('./products/product'):
            ean = product_elem.get('ean')
            sku = product_elem.get('sku')
            name = product_elem.find('name').text
            category_name = product_elem.find('category').text
            brand_name = product_elem.find('brand').text
            quantity_sold = int(product_elem.find('quantity_sold').text)
            unit_price = Decimal(product_elem.find('unit_price').text)

            brand, _ = Brand.objects.get_or_create(name=brand_name)
            category, _ = Category.objects.get_or_create(name=category_name)

            product, _ = Product.objects.update_or_create(
                ean=ean,
                defaults={
                    'sku': sku, 
                    'name': name,
                    'category': category,
                    'brand': brand
                }
            )

            total_revenue = unit_price * quantity_sold

            SalesData.objects.create(
                report=report,
                product=product,
                quantity_sold=quantity_sold,
                total_revenue=total_revenue,
            )
        return True, None
    except ET.ParseError as e:
        return False, f"XML Parse Error: {e}"
    except Exception as e:
        return False, f"An unexpected error occurred: {e}"
