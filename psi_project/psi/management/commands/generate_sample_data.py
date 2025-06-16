from django.core.management.base import BaseCommand
import os
import xml.etree.ElementTree as ET
from xml.dom import minidom
import random
from datetime import date, timedelta

class Command(BaseCommand):
    help = 'Generates sample XML data files in the new detailed format.'

    def handle(self, *args, **options):
        stores = [
            # Gigatron
            {'name': 'Gigatron', 'address': 'Bulevar Vudroa Vilsona 12, Beograd 11000'},
            {'name': 'Gigatron', 'address': 'Bulevar oslobođenja 119, Novi Sad 21000'},
            {'name': 'Gigatron', 'address': 'Bulevar Nemanjića 11, Niš 18000'},

            # Tehnomanija
            {'name': 'Tehnomanija', 'address': 'Bulevar Mihajla Pupina 4, Beograd 11070'},
            {'name': 'Tehnomanija', 'address': 'Sentandrejski put 11, Novi Sad 21000'},
            {'name': 'Tehnomanija', 'address': 'Bulevar kraljice Marije 56, Kragujevac 34000'},

            # WinWin (for historical data)
            {'name': 'WinWin', 'address': 'Knez Mihailova 5, Beograd 11000'},

            # BC Group
            {'name': 'BC Group', 'address': 'Durmitorska 3, Beograd 11000'},

            # Dr Techno
            {'name': 'Dr Techno', 'address': 'Bulevar kralja Aleksandra 192, Beograd 11050'},
            {'name': 'Dr Techno', 'address': 'Bulevar Arsenija Čarnojevića 95, Novi Beograd 11070'},

            # Comtrade Shop
            {'name': 'Comtrade Shop', 'address': 'Jurija Gagarina 16, Beograd 11070'},
            {'name': 'Comtrade Shop', 'address': 'Bulevar oslobođenja 102, Novi Sad 21000'},
        ]
        products_master = [
            # Graphics Cards
            {'ean': '4719072618536', 'sku': 'MSI-RTX4090-GAMINGX', 'name': 'MSI GeForce RTX 4090 Gaming X Trio 24G', 'category': 'Graphics Cards', 'brand': 'MSI', 'unit_price': 1999.99},
            {'ean': '0843368065307', 'sku': 'AMD-RX7900XTX-24GB', 'name': 'Sapphire Nitro+ AMD Radeon RX 7900 XTX 24GB', 'category': 'Graphics Cards', 'brand': 'Sapphire', 'unit_price': 1199.99},

            # Processors
            {'ean': '5032037233679', 'sku': 'INTEL-I9-13900K', 'name': 'Intel Core i9-13900K', 'category': 'Processors', 'brand': 'Intel', 'unit_price': 589.00},
            {'ean': '0730143314392', 'sku': 'AMD-R9-7950X', 'name': 'AMD Ryzen 9 7950X', 'category': 'Processors', 'brand': 'AMD', 'unit_price': 549.00},

            # Memory
            {'ean': '0843591071393', 'sku': 'COR-DDR5-32GB-VENGEANCE', 'name': 'Corsair Vengeance 32GB (2x16GB) DDR5 5600MHz', 'category': 'Memory', 'brand': 'Corsair', 'unit_price': 119.99},
            {'ean': '0740617325606', 'sku': 'KING-DDR5-32GB-FURY', 'name': 'Kingston FURY Beast 32GB (2x16GB) DDR5 6000MHz', 'category': 'Memory', 'brand': 'Kingston', 'unit_price': 124.99},

            # Storage
            {'ean': '8806092026636', 'sku': 'SAMSUNG-980PRO-1TB', 'name': 'Samsung 980 Pro 1TB NVMe SSD', 'category': 'Storage', 'brand': 'Samsung', 'unit_price': 109.99},
            {'ean': '0718037875543', 'sku': 'WD-BLACK-SN850X-2TB', 'name': 'WD Black SN850X 2TB NVMe SSD', 'category': 'Storage', 'brand': 'Western Digital', 'unit_price': 159.99},

            # Motherboards
            {'ean': '4711081498327', 'sku': 'ASUS-ROG-Z790-HERO', 'name': 'ASUS ROG Maximus Z790 Hero', 'category': 'Motherboards', 'brand': 'ASUS', 'unit_price': 629.99},
            {'ean': '4719331830172', 'sku': 'GIGA-B650-AORUS-ELITE', 'name': 'Gigabyte B650 AORUS Elite AX', 'category': 'Motherboards', 'brand': 'Gigabyte', 'unit_price': 219.99},

            # Laptops
            {'ean': '0194252198571', 'sku': 'APPLE-MBP-14-M1', 'name': 'Apple MacBook Pro 14" M1 Pro', 'category': 'Laptops', 'brand': 'Apple', 'unit_price': 1999.00},
            {'ean': '0196118999999', 'sku': 'DELL-XPS-15-9520', 'name': 'Dell XPS 15 (9520)', 'category': 'Laptops', 'brand': 'Dell', 'unit_price': 2349.00},

            # Monitors
            {'ean': '8806090781259', 'sku': 'SAMSUNG-ODYSSEY-G7', 'name': 'Samsung Odyssey G7 27"', 'category': 'Monitors', 'brand': 'Samsung', 'unit_price': 599.99},
            {'ean': '0889955031458', 'sku': 'LG-27GP850-B', 'name': 'LG 27GP850-B UltraGear 27"', 'category': 'Monitors', 'brand': 'LG', 'unit_price': 449.99},

            # Peripherals
            {'ean': '9876543210987', 'sku': 'LOGI-502', 'name': 'Logitech G502 Hero Mouse', 'category': 'Mice', 'brand': 'Logitech', 'unit_price': 80.00},
            {'ean': '9876543210988', 'sku': 'LOGI-915', 'name': 'Logitech G915 TKL Keyboard', 'category': 'Keyboards', 'brand': 'Logitech', 'unit_price': 230.00},
            {'ean': '811659039989', 'sku': 'RAZER-BLACKSHARK-V2', 'name': 'Razer BlackShark V2', 'category': 'Headsets', 'brand': 'Razer', 'unit_price': 99.99},
            {'ean': '0617885022628', 'sku': 'STEEL-APEX-PRO', 'name': 'SteelSeries Apex Pro TKL Keyboard', 'category': 'Keyboards', 'brand': 'SteelSeries', 'unit_price': 179.99},
        ]
        year = 2024
        weeks = range(15, 25)  # 10 weeks

        output_dir = 'sample_data/xml_reports'
        os.makedirs(output_dir, exist_ok=True)

        for f in os.listdir(output_dir):
            if f.endswith('.xml'):
                os.remove(os.path.join(output_dir, f))

        file_count = 0
        for store in stores:
            for week in weeks:
                if random.random() > 0.8: continue

                store_name_part = store['name'].replace(' ', '_')
                store_address_part = store['address'].replace(' ', '_').replace(',', '')
                filename = f"{store_name_part}_{store_address_part}_W{week}_{year}.xml"

                root = ET.Element('psi_report')
                ET.SubElement(root, 'store_name').text = store['name']
                ET.SubElement(root, 'store_address').text = store['address']
                ET.SubElement(root, 'week_number').text = str(week)
                ET.SubElement(root, 'year').text = str(year)
                report_date = date.fromisocalendar(year, week, 1) # Monday of that week
                ET.SubElement(root, 'report_date').text = report_date.isoformat()

                products_element = ET.SubElement(root, 'products')
                report_products = random.sample(products_master, random.randint(3, len(products_master)))

                for p_data in report_products:
                    product_element = ET.SubElement(products_element, 'product', ean=p_data['ean'], sku=p_data['sku'])
                    ET.SubElement(product_element, 'name').text = p_data['name']
                    ET.SubElement(product_element, 'category').text = p_data['category']
                    ET.SubElement(product_element, 'brand').text = p_data['brand']
                    
                    quantity_sold = random.randint(1, 25)
                    inventory_end = random.randint(5, 50)
                    inventory_start = inventory_end + quantity_sold

                    ET.SubElement(product_element, 'quantity_sold').text = str(quantity_sold)
                    ET.SubElement(product_element, 'unit_price').text = f"{p_data['unit_price']:.2f}"
                    ET.SubElement(product_element, 'inventory_start').text = str(inventory_start)
                    ET.SubElement(product_element, 'inventory_end').text = str(inventory_end)

                xml_str = ET.tostring(root, 'utf-8')
                reparsed = minidom.parseString(xml_str)
                pretty_xml_str = reparsed.toprettyxml(indent="  ")

                file_path = os.path.join(output_dir, filename)
                with open(file_path, 'w', encoding='utf-8') as f:
                    f.write(pretty_xml_str)
                file_count += 1

        self.stdout.write(self.style.SUCCESS(f'Successfully generated {file_count} sample XML files in the new format.'))
