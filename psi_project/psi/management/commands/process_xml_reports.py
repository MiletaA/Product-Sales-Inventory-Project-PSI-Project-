from django.core.management.base import BaseCommand, CommandError
from django.db import transaction
import os
import xml.etree.ElementTree as ET
from psi.models import Store, WeeklyReport
from psi.utils import process_xml_file

class Command(BaseCommand):
    help = 'Processes XML reports from a specified directory and loads them into the database.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--directory',
            type=str,
            default='sample_data/xml_reports',
            help='The directory containing the XML files. Defaults to sample_data/xml_reports.'
        )

    @transaction.atomic
    def handle(self, *args, **options):
        directory = options['directory']
        if not os.path.isdir(directory):
            raise CommandError(f'Directory "{directory}" does not exist')

        # Pre-populate stores to ensure they exist.
        stores_data = [
            {'name': 'Tehnomanija', 'address': 'Zmaj Jovina 25, Novi Sad 21000'},
            {'name': 'Gigatron', 'address': 'Bulevar Oslobodjenja 102, Novi Sad 21000'},
            {'name': 'WinWin', 'address': 'Knez Mihailova 5, Beograd 11000'},
            {'name': 'BC Group', 'address': 'Durmitorska 3, Beograd 11000'},
        ]
        for store_info in stores_data:
            Store.objects.get_or_create(
                name=store_info['name'],
                address=store_info['address']
            )

        for filename in os.listdir(directory):
            if not filename.endswith('.xml'):
                continue

            file_path = os.path.join(directory, filename)
            
            try:
                tree = ET.parse(file_path)
                root = tree.getroot()
                store_name = root.find('store_name').text
                store_address = root.find('store_address').text
                week = int(root.find('week_number').text)
                year = int(root.find('year').text)
            except (ET.ParseError, AttributeError, ValueError) as e:
                self.stderr.write(self.style.ERROR(f"Error parsing basic data from {filename}: {e}"))
                continue

            try:
                store = Store.objects.get(name=store_name, address=store_address)
            except Store.DoesNotExist:
                self.stderr.write(self.style.ERROR(f"Store '{store_name}' with address '{store_address}' not found in DB for report {filename}."))
                continue

            report, created = WeeklyReport.objects.get_or_create(
                store=store,
                week_number=week,
                year=year
            )

            # Process if it's new or was not processed before
            if created or not report.processed:
                success, error = process_xml_file(report.report_id, file_path)
                if success:
                    report.processed = True
                    report.save()
                    self.stdout.write(self.style.SUCCESS(f'Successfully processed {filename}'))
                else:
                    self.stderr.write(self.style.ERROR(f'Error processing sales data in {filename}: {error}'))
            else:
                 self.stdout.write(self.style.WARNING(f'Report {filename} already processed. Skipping.'))
        
        self.stdout.write(self.style.SUCCESS('\nAll reports processed.'))
