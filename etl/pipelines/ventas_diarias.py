"""
Example pipeline: Ventas Diarias
"""
import os
import sys
from pathlib import Path

# Add src to path
sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from src.main import ETLPipeline, PipelineConfig
from src.extract.csv_extractor import CSVExtractor
from src.validate.base import BaseValidator
from src.validate.schemas import get_schema


def run_ventas_diarias(data_path: str = None):
    """Run daily sales ETL pipeline."""
    
    # Configuration
    db_connection = os.environ.get(
        'DB_CONNECTION_STRING',
        'postgresql://kpi_user:kpi_pass_dev@postgres:5432/kpi_platform'
    )
    
    config = PipelineConfig(
        db_connection_string=db_connection,
        etl_batch_size=1000,
        log_level=os.environ.get('LOG_LEVEL', 'INFO')
    )
    
    # Create pipeline
    pipeline = ETLPipeline(config)
    
    # Configure extractor (CSV)
    csv_path = data_path or '/data/ventas.csv'
    extractor = CSVExtractor({
        'file_path': csv_path,
        'encoding': 'utf-8',
        'delimiter': ','
    })
    
    # Configure validator
    validator = BaseValidator(get_schema('ventas'))
    
    # Run pipeline
    result = pipeline.run(
        extractor=extractor,
        validator=validator,
        target_table='fact_kpi',  # Or a staging table
        unique_keys=['kpi_definicion_id', 'dim_tiempo_id', 'dim_unidad_id'],
        source_name='ventas_diarias',
        extract_params={'file_path': csv_path}
    )
    
    pipeline.close()
    
    return result


def create_sample_ventas_csv(output_path: str = '/data/ventas.csv'):
    """Create sample sales CSV for testing."""
    
    import pandas as pd
    from datetime import datetime, timedelta
    import random
    
    # Generate sample data
    data = []
    base_date = datetime(2026, 1, 1)
    
    for i in range(100):
        fecha = base_date + timedelta(days=random.randint(0, 90))
        
        data.append({
            'fecha': fecha.strftime('%Y-%m-%d'),
            'monto': round(random.uniform(1000, 50000), 2),
            'codigo_producto': f'PROD-{random.randint(1, 20):03d}',
            'codigo_unidad': f'SUC{random.randint(1, 7):03d}',
            'categoria': random.choice(['ELECTRONICA', 'ROPA', 'ALIMENTOS', 'OTROS'])
        })
    
    df = pd.DataFrame(data)
    
    # Ensure directory exists
    Path(output_path).parent.mkdir(parents=True, exist_ok=True)
    
    df.to_csv(output_path, index=False)
    print(f"Created sample CSV: {output_path}")
    print(f"Records: {len(df)}")


if __name__ == '__main__':
    # Create sample data
    create_sample_ventas_csv()
    
    # Run pipeline
    result = run_ventas_diarias()
    
    print(f"\nResult: {result}")
