from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [('core', '0022_document_corrections_and_review_history')]
    operations = [
        migrations.AddField(
            model_name='document', name='classifier_status',
            field=models.CharField(blank=True, default='', max_length=32),
        ),
    ]
