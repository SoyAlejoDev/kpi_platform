"""
Schema Validator - Valida datos contra schemas definidos
"""
import pandas as pd
from typing import Optional
from .schemas import get_schema


class SchemaValidator:
    """Validador de esquemas para datos ETL"""
    
    def __init__(self, schema_name: str = 'ventas'):
        self.schema_name = schema_name
    
    def validate(self, df: pd.DataFrame, batch_id: str) -> pd.DataFrame:
        """
        Valida el DataFrame contra el schema.
        Usa soft-fail: filtra filas inválidas en lugar de lanzar excepción.
        """
        try:
            schema = get_schema(self.schema_name)
            # Validar y obtener solo filas válidas
            validated = schema.validate(df, lazy=False)
            return validated
        except Exception as e:
            # Soft-fail: retornar DataFrame vacío o filtrado
            print(f"Validation warning for batch {batch_id}: {e}")
            # Retornar solo filas que pasan validación básica
            valid_rows = []
            for idx, row in df.iterrows():
                try:
                    # Validación básica de monto positivo
                    if 'monto' in row and row['monto'] < 0:
                        continue
                    valid_rows.append(row)
                except:
                    continue
            
            if valid_rows:
                return pd.DataFrame(valid_rows)
            return pd.DataFrame()
    
    def is_valid(self, df: pd.DataFrame) -> bool:
        """Verifica si el DataFrame es válido"""
        try:
            schema = get_schema(self.schema_name)
            schema.validate(df)
            return True
        except:
            return False
