# KPI Platform - Diseño del Pipeline ETL

## 1. Visión General del ETL

El pipeline ETL es el motor de procesamiento de datos de la plataforma. Su responsabilidad es extraer datos de diversas fuentes, validarlos, transformarlos según las reglas de negocio y cargarlos en el Data Mart de manera idempotente.

### 1.1 Flujo de Datos

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   EXTRACT   │───▶│   VALIDATE  │───▶│ TRANSFORM   │───▶│    LOAD     │
│   (Python)  │    │  (Pandera)  │    │  (Pandas)   │    │ (SQLAlchemy)│
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
       │                  │                   │                  │
       ▼                  ▼                   ▼                  ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│  Fuentes de │    │   Esquemas   │    │  Reglas de   │    │   Data Mart │
│    Datos    │    │  de Entrada  │    │   Negocio   │    │  (PostgreSQL)│
└─────────────┘    └─────────────┘    └─────────────┘    └─────────────┘
```

---

## 2. Arquitectura del ETL

### 2.1 Estructura de Carpetas

```
etl/
├── src/
│   ├── __init__.py
│   ├── main.py                 # Punto de entrada
│   ├── config.py               # Configuración
│   ├── logger.py               # Logging
│   ├── extract/
│   │   ├── __init__.py
│   │   ├── base.py             # Clase abstracta extractor
│   │   ├── csv_extractor.py    #Extractor CSV
│   │   ├── api_extractor.py    #Extractor API REST
│   │   └── database_extractor.py #Extractor BD
│   ├── validate/
│   │   ├── __init__.py
│   │   ├── base.py             # Clase abstracta validador
│   │   └── schemas.py          # Esquemas Pandera
│   ├── transform/
│   │   ├── __init__.py
│   │   ├── base.py             # Clase abstracta transformador
│   │   ├── calculators.py      # Cálculos de KPIs
│   │   └── aggregators.py      # Agregaciones
│   ├── load/
│   │   ├── __init__.py
│   │   ├── base.py             # Clase abstracta loader
│   │   └── postgres_loader.py  # Carga a PostgreSQL
│   ├── models/
│   │   ├── __init__.py
│   │   └── database.py         # Modelos SQLAlchemy
│   └── utils/
│       ├── __init__.py
│       └── helpers.py          # Utilidades
├── tests/
│   ├── __init__.py
│   ├── test_extract.py
│   ├── test_validate.py
│   ├── test_transform.py
│   └── test_load.py
├── pipelines/
│   ├── ventas_diarias.py       # Pipeline ejemplo
│   └── inventario.py          # Otro pipeline
├── requirements.txt
├── pyproject.toml
├── docker-compose.etl.yml
└── README.md
```

---

## 3. Extracción (Extract)

### 3.1 Clase Base del Extractor

```python
# src/extract/base.py
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any, Dict, Iterator
import pandas as pd

@dataclass
class ExtractionResult:
    """Resultado de una extracción"""
    data: pd.DataFrame
    source_name: str
    record_count: int
    metadata: Dict[str, Any]

class BaseExtractor(ABC):
    """Clase abstracta para extractores"""
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.logger = None  # Inyectar logger
    
    @abstractmethod
    def extract(self, **kwargs) -> ExtractionResult:
        """Método principal de extracción"""
        pass
    
    def validate_connection(self) -> bool:
        """Valida conexión a la fuente"""
        pass
```

---

### 3.2 Extractor CSV

```python
# src/extract/csv_extractor.py
import pandas as pd
from pathlib import Path
from .base import BaseExtractor, ExtractionResult

class CSVExtractor(BaseExtractor):
    """Extractor para archivos CSV"""
    
    def __init__(self, config: dict):
        super().__init__(config)
        self.file_path = config.get('file_path')
        self.delimiter = config.get('delimiter', ',')
        self.encoding = config.get('encoding', 'utf-8')
    
    def extract(self, **kwargs) -> ExtractionResult:
        """Extrae datos de un archivo CSV"""
        
        file_path = kwargs.get('file_path', self.file_path)
        
        df = pd.read_csv(
            file_path,
            delimiter=self.delimiter,
            encoding=self.encoding,
            **self.config.get('read_options', {})
        )
        
        return ExtractionResult(
            data=df,
            source_name=str(file_path),
            record_count=len(df),
            metadata={
                'columns': list(df.columns),
                'dtypes': df.dtypes.to_dict()
            }
        )
```

---

### 3.3 Extractor API REST

```python
# src/extract/api_extractor.py
import requests
import pandas as pd
from typing import Dict, Any, List
from .base import BaseExtractor, ExtractionResult

class APIExtractor(BaseExtractor):
    """Extractor para APIs REST"""
    
    def __init__(self, config: dict):
        super().__init__(config)
        self.base_url = config.get('base_url')
        self.auth = config.get('auth')  # {'type': 'bearer', 'token': '...'}
        self.headers = config.get('headers', {})
    
    def extract(self, endpoint: str, params: Dict = None, **kwargs) -> ExtractionResult:
        """Extrae datos de un endpoint REST"""
        
        url = f"{self.base_url}{endpoint}"
        
        response = requests.get(
            url,
            params=params,
            headers=self.headers,
            auth=self._get_auth(),
            timeout=30
        )
        response.raise_for_status()
        
        data = response.json()
        
        # Normalizar a DataFrame
        if isinstance(data, list):
            df = pd.json_normalize(data)
        elif isinstance(data, dict) and 'data' in data:
            df = pd.json_normalize(data['data'])
        else:
            df = pd.DataFrame([data])
        
        return ExtractionResult(
            data=df,
            source_name=url,
            record_count=len(df),
            metadata={'status_code': response.status_code}
        )
    
    def _get_auth(self):
        """Obtiene autenticación configurada"""
        if self.auth:
            if self.auth.get('type') == 'bearer':
                return requests.auth.HTTPBearerAuth(self.auth['token'])
        return None
```

---

### 3.4 Extractor de Base de Datos

```python
# src/extract/database_extractor.py
import pandas as pd
from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from .base import BaseExtractor, ExtractionResult

class DatabaseExtractor(BaseExtractor):
    """Extractor para bases de datos relacionales"""
    
    def __init__(self, config: dict):
        super().__init__(config)
        self.connection_string = config.get('connection_string')
        self.engine: Engine = None
    
    def connect(self):
        """Crea conexión a la base de datos"""
        self.engine = create_engine(self.connection_string)
        return self
    
    def extract(self, query: str = None, table: str = None, **kwargs) -> ExtractionResult:
        """Extrae datos de una tabla o consulta SQL"""
        
        if query:
            df = pd.read_sql(query, self.engine)
        elif table:
            df = pd.read_sql_table(table, self.engine)
        else:
            raise ValueError("Debe especificar 'query' o 'table'")
        
        return ExtractionResult(
            data=df,
            source_name=table or "custom_query",
            record_count=len(df),
            metadata={'query': query or f"SELECT * FROM {table}"}
        )
```

---

## 4. Validación (Validate)

### 4.1 Esquemas con Pandera

```python
# src/validate/schemas.py
import pandera as pa
from pandera import Column, Check, DataFrameSchema
from datetime import datetime

# Schema para datos de ventas
ventas_schema = DataFrameSchema({
    "fecha": Column(
        pa.DateTime,
        Check.greater_than=datetime(2020, 1, 1),
        Check.less_than=datetime.now(),
        nullable=False,
        description="Fecha de la transacción"
    ),
    "monto": Column(
        pa.Float,
        Check.greater_than_or_equal_to(0),
        nullable=False,
        description="Monto de la venta"
    ),
    "codigo_producto": Column(
        pa.String,
        Check.str_length(min_length=1, max_length=50),
        nullable=False
    ),
    "codigo_unidad": Column(
        pa.String,
        Check.str_length(min_length=1, max_length=20),
        nullable=False,
        description="Código de la unidad operativa"
    ),
    "categoria": Column(
        pa.String,
        Check.isin(["ELECTRONICA", "ROPA", "ALIMENTOS", "OTROS"]),
        nullable=True
    )
})

# Schema para metadatos
metadata_schema = DataFrameSchema({
    "etl_batch_id": Column(pa.Int, Check.greater_than(0)),
    "fecha_carga": Column(pa.DateTime, nullable=False),
    "fuente": Column(pa.String, nullable=False)
})
```

---

### 4.2 Validador

```python
# src/validate/base.py
import pandera as pa
from pandera import DataFrameSchema
from dataclasses import dataclass
from typing import List, Dict, Any
import pandas as pd

@dataclass
class ValidationResult:
    """Resultado de una validación"""
    is_valid: bool
    errors: List[str]
    warnings: List[str]
    validated_data: pd.DataFrame
    schema_name: str

class BaseValidator:
    """Clase base para validaciones"""
    
    def __init__(self, schema: DataFrameSchema):
        self.schema = schema
    
    def validate(self, df: pd.DataFrame) -> ValidationResult:
        """Ejecuta validación con Pandera"""
        
        try:
            # Validar contra el schema
            validated_df = self.schema.validate(df)
            
            return ValidationResult(
                is_valid=True,
                errors=[],
                warnings=self._check_warnings(df),
                validated_data=validated_df,
                schema_name=self.schema.name
            )
            
        except pa.errors.SchemaErrors as e:
            return ValidationResult(
                is_valid=False,
                errors=[str(err) for err in e.errors],
                warnings=self._check_warnings(df),
                validated_data=e.valid_data if hasattr(e, 'valid_data') else df,
                schema_name=self.schema.name
            )
    
    def _check_warnings(self, df: pd.DataFrame) -> List[str]:
        """Verificaciones que generan warnings pero no fallan"""
        warnings = []
        
        # Ejemplo: valores nulos que se llenarán con default
        null_counts = df.isnull().sum()
        for col, count in null_counts.items():
            if count > 0:
                warnings.append(f"Columna '{col}': {count} valores nulos seránfilling with default")
        
        return warnings
```

---

## 5. Transformación (Transform)

### 5.1 Calculadora de KPIs

```python
# src/transform/calculators.py
import pandas as pd
import numpy as np
from typing import Dict, Any, Callable
from dataclasses import dataclass

@dataclass
class KPIResult:
    """Resultado del cálculo de un KPI"""
    kpi_code: str
    values: pd.DataFrame
    calculation_time: float
    record_count: int

class KPICalculator:
    """Calculadora de KPIs basada en fórmulas configurables"""
    
    def __init__(self, kpi_definition: Dict[str, Any]):
        self.kpi_code = kpi_definition['codigo']
        self.formula = kpi_definition['formula']
        self.unit = kpi_definition.get('unidad_medida')
    
    def calculate(self, df: pd.DataFrame, **kwargs) -> KPIResult:
        """Calcula el KPI según la fórmula configurada"""
        
        import time
        start_time = time.time()
        
        # Preparar datos (agrupar por tiempo y unidad)
        grouped = self._prepare_data(df, kwargs.get('group_by', ['fecha', 'codigo_unidad']))
        
        # Evaluar fórmula de manera segura
        result = self._evaluate_formula(grouped)
        
        calculation_time = time.time() - start_time
        
        return KPIResult(
            kpi_code=self.kpi_code,
            values=result,
            calculation_time=calculation_time,
            record_count=len(result)
        )
    
    def _prepare_data(self, df: pd.DataFrame, group_by: list) -> pd.DataFrame:
        """Prepara datos para cálculo"""
        
        # Agregar columnas necesarias si no existen
        if 'fecha' not in df.columns:
            if 'datetime' in df.columns:
                df['fecha'] = df['datetime']
        
        # Agrupar por dimensiones
        agg_dict = {}
        numeric_cols = df.select_dtypes(include=[np.number]).columns
        for col in numeric_cols:
            agg_dict[col] = 'sum'
        
        return df.groupby(group_by, as_index=False).agg(agg_dict)
    
    def _evaluate_formula(self, df: pd.DataFrame) -> pd.DataFrame:
        """Evalúa la fórmula del KPI de forma segura"""
        
        # Mapeo de operaciones permitidas
        allowed_names = {
            'SUM': np.sum,
            'AVG': np.mean,
            'COUNT': np.count_nonzero,
            'MIN': np.min,
            'MAX': np.max,
        }
        
        # Reemplazar nombres de columnas en la fórmula
        formula = self.formula
        
        # Agregar columnas como variables locales
        local_vars = {col: df[col].values for col in df.columns}
        local_vars.update(allowed_names)
        
        try:
            # Evaluar fórmula de manera segura
            result = eval(formula, {"__builtins__": {}}, local_vars)
            
            # Asegurar que sea un DataFrame
            if isinstance(result, (int, float)):
                result = pd.DataFrame({'valor': [result]})
            
            return result
            
        except Exception as e:
            raise ValueError(f"Error al evaluar fórmula '{self.formula}': {str(e)}")
```

---

### 5.2 Agregaciones

```python
# src/transform/aggregators.py
import pandas as pd
from typing import List, Dict, Any

class DataAggregator:
    """Agregador de datos para diferentes granularidades"""
    
    AGGREGATIONS = {
        'diario': {'freq': 'D', 'fecha': 'first'},
        'semanal': {'freq': 'W-MON', 'fecha': 'first'},
        'mensual': {'freq': 'MS', 'fecha': 'first'},
        'trimestral': {'freq': 'QS', 'fecha': 'first'},
        'anual': {'freq': 'AS', 'fecha': 'first'}
    }
    
    def aggregate(
        self, 
        df: pd.DataFrame, 
        aggregation_type: str,
        value_columns: List[str] = None
    ) -> pd.DataFrame:
        """Agrega datos según el tipo especificado"""
        
        if aggregation_type not in self.AGGREGATIONS:
            raise ValueError(f"Tipo de agregación '{aggregation_type}' no válido")
        
        if 'fecha' not in df.columns:
            raise ValueError("DataFrame debe tener columna 'fecha'")
        
        df = df.copy()
        df['fecha'] = pd.to_datetime(df['fecha'])
        df = df.set_index('fecha')
        
        agg_config = self.AGGREGATIONS[aggregation_type]
        
        if value_columns is None:
            value_columns = df.select_dtypes(include=['number']).columns.tolist()
        
        result = df[value_columns].resample(agg_config['freq']).sum()
        result = result.reset_index()
        
        return result
```

---

## 6. Carga (Load)

### 6.1 Loader PostgreSQL

```python
# src/load/postgres_loader.py
from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.dialects.postgresql import insert
from typing import List, Dict, Any
import pandas as pd
from datetime import datetime
import logging

class PostgresLoader:
    """Loader para PostgreSQL con soporte idempotente"""
    
    def __init__(self, connection_string: str, batch_size: int = 1000):
        self.engine = create_engine(connection_string)
        self.Session = sessionmaker(bind=self.engine)
        self.batch_size = batch_size
        self.logger = logging.getLogger(__name__)
    
    def load(
        self,
        df: pd.DataFrame,
        table_name: str,
        unique_keys: List[str],
        etl_batch_id: int,
        if_exists: str = 'append'
    ) -> Dict[str, int]:
        """Carga datos de forma idempotente"""
        
        records_inserted = 0
        records_updated = 0
        
        # Agregar metadata
        df = df.copy()
        df['etl_batch_id'] = etl_batch_id
        df['created_at'] = datetime.now()
        
        with self.Session() as session:
            for start_idx in range(0, len(df), self.batch_size):
                batch = df.iloc[start_idx:start_idx + self.batch_size]
                
                # Usar UPSERT (INSERT ON CONFLICT)
                stmt = insert(
                    self._get_table(table_name)
                ).values(batch.to_dict('records'))
                
                # Configurar actualización en conflicto
                update_dict = {
                    c.name: c 
                    for c in stmt.excluded 
                    if c.name not in unique_keys + ['id', 'created_at']
                }
                
                stmt = stmt.on_conflict_do_update(
                    index_elements=unique_keys,
                    set_=update_dict
                )
                
                result = session.execute(stmt)
                
                if result.rowcount > 0:
                    # Determinar inserts vs updates
                    # (PostgreSQL no retorna esta info directamente)
                    records_inserted += len(batch)
                
                session.commit()
                
                self.logger.info(
                    f"Batch cargado: {len(batch)} registros "
                    f"(total: {start_idx + len(batch)}/{len(df)})"
                )
        
        return {
            'inserted': records_inserted,
            'updated': records_updated,
            'total': len(df)
        }
    
    def _get_table(self, table_name: str):
        """Obtiene objeto Table de SQLAlchemy"""
        from sqlalchemy import Table, MetaData
        metadata = MetaData()
        return Table(table_name, metadata, autoload_with=self.engine)
```

---

## 7. Logging y Trazabilidad

### 7.1 Logger Configuración

```python
# src/logger.py
import logging
import sys
from datetime import datetime
from pathlib import Path

def setup_logger(name: str, log_file: str = None, level=logging.INFO):
    """Configura logger con formato estándar"""
    
    logger = logging.getLogger(name)
    logger.setLevel(level)
    
    # Formato
    formatter = logging.Formatter(
        '%(asctime)s | %(levelname)-8s | %(name)s | %(message)s',
        datefmt='%Y-%m-%d %H:%M:%S'
    )
    
    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)
    
    # File handler (opcional)
    if log_file:
        log_path = Path(log_file)
        log_path.parent.mkdir(parents=True, exist_ok=True)
        
        file_handler = logging.FileHandler(log_file)
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)
    
    return logger
```

---

### 7.2 Registro en etl_log

```python
# src/models/database.py
from sqlalchemy import Column, Integer, String, DateTime, Text, Enum
from sqlalchemy.ext.declarative import declarative_base
from datetime import datetime
import enum

Base = declarative_base()

class ETLState(enum.Enum):
    RUNNING = "RUNNING"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"

class ETLLog(Base):
    """Modelo para registro de ejecuciones ETL"""
    
    __tablename__ = 'etl_log'
    
    id = Column(Integer, primary_key=True)
    nombre_proceso = Column(String(255), nullable=False)
    fecha_inicio = Column(DateTime, nullable=False, default=datetime.now)
    fecha_fin = Column(DateTime, nullable=True)
    registros_leidos = Column(Integer, default=0)
    registros_insertados = Column(Integer, default=0)
    registros_actualizados = Column(Integer, default=0)
    errores = Column(Text, nullable=True)
    estado = Column(String(20), nullable=False, default=ETLState.RUNNING.value)
    created_at = Column(DateTime, default=datetime.now)
```

---

## 8. Pipeline Completo Ejemplo

```python
# pipelines/ventas_diarias.py
import sys
sys.path.insert(0, '/path/to/etl')

from src.main import ETLPipeline
from src.extract.csv_extractor import CSVExtractor
from src.extract.api_extractor import APIExtractor
from src.validate.schemas import ventas_schema
from src.validate.base import BaseValidator
from src.transform.calculators import KPICalculator
from src.load.postgres_loader import PostgresLoader
from src.logger import setup_logger
from src.models.database import ETLLog
from sqlalchemy.orm import Session
from datetime import datetime

def run_ventas_diarias():
    """Pipeline de ventas diarias"""
    
    # Logger
    logger = setup_logger('ventas_diarias', '/logs/ventas_diarias.log')
    logger.info("Iniciando pipeline de ventas diarias")
    
    # Inicializar componentes
    config = {
        'connection_string': 'postgresql://user:pass@localhost:5432/kpi_platform'
    }
    
    extractor = CSVExtractor({'file_path': '/data/ventas.csv'})
    validator = BaseValidator(ventas_schema)
    loader = PostgresLoader(config['connection_string'])
    
    # Crear registro de ejecución
    session = Session(loader.engine)
    etl_log = ETLLog(
        nombre_proceso='etl_ventas_diarias',
        fecha_inicio=datetime.now(),
        estado='RUNNING'
    )
    session.add(etl_log)
    session.commit()
    etl_batch_id = etl_log.id
    session.close()
    
    try:
        # EXTRACT
        logger.info("Fase: Extracción")
        result = extractor.extract()
        logger.info(f"Registros extraídos: {result.record_count}")
        
        # VALIDATE
        logger.info("Fase: Validación")
        validation = validator.validate(result.data)
        
        if not validation.is_valid:
            raise ValueError(f"Validación fallida: {validation.errors}")
        
        logger.warning(f"Warnings: {validation.warnings}")
        
        # TRANSFORM
        logger.info("Fase: Transformación")
        kpi_calc = KPICalculator({
            'codigo': 'VENTAS_NETAS',
            'formula': 'SUM(monto)',
            'unidad_medida': 'currency'
        })
        kpi_result = kpi_calc.calculate(validation.validated_data)
        
        # LOAD
        logger.info("Fase: Carga")
        load_result = loader.load(
            df=kpi_result.values,
            table_name='fact_kpi',
            unique_keys=['kpi_definicion_id', 'dim_tiempo_id', 'dim_unidad_id'],
            etl_batch_id=etl_batch_id
        )
        
        # Actualizar log
        session = Session(loader.engine)
        etl_log = session.query(ETLLog).get(etl_batch_id)
        etl_log.fecha_fin = datetime.now()
        etl_log.registros_leidos = result.record_count
        etl_log.registros_insertados = load_result['inserted']
        etl_log.registros_actualizados = load_result['updated']
        etl_log.estado = 'COMPLETED'
        session.commit()
        session.close()
        
        logger.info(f"Pipeline completado: {load_result}")
        
    except Exception as e:
        logger.error(f"Pipeline falló: {str(e)}")
        
        # Actualizar log con error
        session = Session(loader.engine)
        etl_log = session.query(ETLLog).get(etl_batch_id)
        etl_log.fecha_fin = datetime.now()
        etl_log.errores = str(e)
        etl_log.estado = 'FAILED'
        session.commit()
        session.close()
        
        raise

if __name__ == '__main__':
    run_ventas_diarias()
```

---

## 9. Manejo de Errores

### 9.1 Estrategias

| Tipo de Error | Estrategia |
|--------------|------------|
| Conexión fallida | Retry con backoff exponencial (3 intentos) |
| Validación fallida | Registrar en log, rechazar batch completo |
| Transformación fallida | Loggear, continuar con siguiente registro |
| Carga fallida | Rollback de transacción, notificar |

### 9.2 Notificaciones

```python
def notify_error(error: Exception, context: dict):
    """Envía notificación de error"""
    
    # Email o Slack webhook
    message = f"""
    🚨 ETL Pipeline Error
    
    Proceso: {context.get('proceso')}
    Error: {str(error)}
    Timestamp: {datetime.now()}
    """
    
    # Enviar a webhook de Slack
    # Enviar email a admins
```

---

## 10. Configuración con Docker

```yaml
# docker-compose.etl.yml
version: '3.8'

services:
  etl:
    build:
      context: ./etl
      dockerfile: Dockerfile
    environment:
      - DB_CONNECTION_STRING=${DB_CONNECTION_STRING}
      - LOG_LEVEL=INFO
    volumes:
      - ./data:/data
      - ./logs:/logs
    depends_on:
      - postgres
    restart: unless-stopped
    networks:
      - kpi-network

  scheduler:
    image: postgres:15
    # Configurar cron para ejecuciones programadas
```

---

*Documento generado para el proyecto de Tesis - KPI Platform*
