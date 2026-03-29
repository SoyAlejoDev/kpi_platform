"""
Validation schemas using Pandera.
"""
import pandera as pa
from pandera import Column, Check, DataFrameSchema
from datetime import datetime


# Schema genérico para datos de ventas
ventas_schema = DataFrameSchema({
    "fecha": Column(
        pa.DateTime,
        Check.greater_than(datetime(2020, 1, 1)),
        Check.less_than(datetime.now()),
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
        nullable=False
    ),
    "codigo_unidad": Column(
        pa.String,
        nullable=False,
        description="Código de la unidad operativa"
    ),
    "categoria": Column(
        pa.String,
        nullable=True
    )
})


# Schema para datos financieros
financiero_schema = DataFrameSchema({
    "periodo": Column(
        pa.String,
        nullable=False,
        description="Período (YYYY-MM o YYYY-Q)"
    ),
    "ingresos": Column(
        pa.Float,
        Check.greater_than_or_equal_to(0),
        nullable=False
    ),
    "gastos": Column(
        pa.Float,
        Check.greater_than_or_equal_to(0),
        nullable=False
    ),
    "codigo_unidad": Column(
        pa.String,
        nullable=False
    )
})


# Schema para datos de RRHH
rrhh_schema = DataFrameSchema({
    "fecha": Column(
        pa.DateTime,
        Check.greater_than(datetime(2020, 1, 1)),
        nullable=False
    ),
    "codigo_empleado": Column(
        pa.String,
        nullable=False
    ),
    "departamento": Column(
        pa.String,
        nullable=False
    ),
    "antiguedad_meses": Column(
        pa.Int,
        Check.greater_than_or_equal_to(0),
        nullable=True
    ),
    "salario": Column(
        pa.Float,
        Check.greater_than_or_equal_to(0),
        nullable=True
    )
})


# Schema para metadatos
metadata_schema = DataFrameSchema({
    "etl_batch_id": Column(pa.Int, Check.greater_than(0)),
    "fecha_carga": Column(pa.DateTime, nullable=False),
    "fuente": Column(pa.String, nullable=False)
})


# Schema flexible (permite cualquier columna)
flexible_schema = DataFrameSchema(
    name="flexible_schema",
    description="Schema that accepts any columns"
)


# Registry de schemas
SCHEMA_REGISTRY = {
    'ventas': ventas_schema,
    'financiero': financiero_schema,
    'rrhh': rrhh_schema,
    'metadata': metadata_schema,
    'flexible': flexible_schema
}


def get_schema(name: str) -> DataFrameSchema:
    """Get schema by name from registry."""
    
    if name not in SCHEMA_REGISTRY:
        raise ValueError(f"Unknown schema: {name}. Available: {list(SCHEMA_REGISTRY.keys())}")
    
    return SCHEMA_REGISTRY[name]


def create_custom_schema(columns: dict, name: str = "custom") -> DataFrameSchema:
    """Create a custom schema dynamically."""
    
    return DataFrameSchema(columns, name=name)
