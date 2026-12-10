from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ("core", "0020_auditlog_export_action"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="SeniorNotification",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("notification_type", models.CharField(choices=[("document_review", "Document review"), ("pension_update", "Pension update")], max_length=24)),
                ("title", models.CharField(max_length=120)),
                ("message", models.CharField(max_length=500)),
                ("target", models.CharField(blank=True, max_length=100)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("read_at", models.DateTimeField(blank=True, null=True)),
                ("senior_citizen", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="notifications", to="core.seniorcitizen")),
            ],
            options={"db_table": "senior_notifications", "ordering": ["-created_at", "-id"]},
        ),
    ]
