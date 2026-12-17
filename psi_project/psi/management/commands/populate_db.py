import os
import re
from django.core.management.base import BaseCommand
from django.conf import settings
from psi.models import Company, Store, Product, WeeklyReport, SalesData
from psi.utils import process_xml_file
from django.core.files.uploadedfile import SimpleUploadedFile

class Command(BaseCommand):
    help = 'Clears existing data and populates the database from sample XML files.'

    def add_arguments(self, parser):
        parser.add_argument(
            '--noinput', '--no-input',
            action='store_false',
            dest='interactive',
            help='Do not prompt for confirmation (used by build.sh on deploy).'
        )
        parser.add_argument(
            '--if-empty',
            action='store_true',
            help='Only populate when there are no weekly reports yet, so real data is never wiped.'
        )

    def handle(self, *args, **options):
        if options['if_empty'] and WeeklyReport.objects.exists():
            self.stdout.write('Database already has reports. Skipping sample data.')
            return

        self.stdout.write(self.style.WARNING('This command will delete all existing data for Companies, Stores, Products, WeeklyReports, and SalesData.'))
        if options['interactive']:
            confirmation = input('Are you sure you want to continue? (y/n): ')
            if confirmation.lower() != 'y':
                self.stdout.write(self.style.ERROR('Operation cancelled.'))
                return

        # Clear existing data
        self.stdout.write('Clearing existing data...')
        SalesData.objects.all().delete()
        WeeklyReport.objects.all().delete()
        Product.objects.all().delete()
        Store.objects.all().delete()
        Company.objects.all().delete()
        self.stdout.write(self.style.SUCCESS('Successfully cleared old data.'))

        # Populate data
        xml_dir = os.path.join(settings.BASE_DIR, 'sample_data', 'xml_reports')
        self.stdout.write(f'Looking for XML files in: {xml_dir}')

        # Define known companies. This helps differentiate company names from store/address parts.
        # Order matters for multi-word names, e.g., 'BC Group' should be checked before 'BC'.
        known_companies = sorted([
            'BC Group', 'Gigatron', 'Tehnomanija', 'WinWin', 'Dr Techno', 'Comtrade Shop'
        ], key=len, reverse=True)

        # Regex to parse filenames like 'CompanyName_StoreAddress_W15_2024.xml'
        pattern = re.compile(r'^(?P<company_store>.+?)_W(?P<week>\d{1,2})_(?P<year>\d{4})\.xml$')

        for filename in os.listdir(xml_dir):
            if not filename.endswith('.xml'):
                continue

            match = pattern.match(filename)
            if not match:
                self.stdout.write(self.style.WARNING(f'Could not parse filename: {filename}'))
                continue

            data = match.groupdict()
            company_store_part = data['company_store'].replace('_', ' ')

            # --- Improved Company and Store Name Logic ---
            company_name = None
            store_address = None

            for name in known_companies:
                if company_store_part.lower().startswith(name.lower()):
                    company_name = name
                    # The rest of the string is the address
                    store_address = company_store_part[len(name):].strip()
                    break

            if not company_name:
                self.stdout.write(self.style.WARNING(f'Unknown company for file: {filename}. Skipping.'))
                continue

            # For the store name, we'll use a combination of company and a part of the address
            # for uniqueness, e.g., "Gigatron - Bulevar Vudroa Vilsona"
            address_part_for_name = ' '.join(store_address.split(' ')[:3])
            store_name = f"{company_name} - {address_part_for_name}"


            week_number = int(data['week'])
            year = int(data['year'])

            self.stdout.write(f'Processing: Company="{company_name}", Store="{store_name}", Week={week_number}, Year={year}')

            # Get or create objects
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
                self.stdout.write(self.style.WARNING(f'Report already existed for {filename}. Skipping processing.'))
                continue

            # Process the XML file
            file_path = os.path.join(xml_dir, filename)
            with open(file_path, 'rb') as f:
                xml_file_content = f.read()
                # Create a file-like object that Django can handle
                xml_file = SimpleUploadedFile(name=filename, content=xml_file_content, content_type='application/xml')

                success, message = process_xml_file(report, xml_file)
                if success:
                    self.stdout.write(self.style.SUCCESS(f'Successfully processed {filename}'))
                else:
                    self.stdout.write(self.style.ERROR(f'Error processing {filename}: {message}'))
                    report.delete() # Clean up failed report entry

        self.stdout.write(self.style.SUCCESS('Database population complete!'))
