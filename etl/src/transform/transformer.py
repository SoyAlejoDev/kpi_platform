"""
Data Transformer - Transforma y normaliza datos extraídos
"""
import pandas as pd
from typing import List, Dict, Any


class Transformer:
    """Transforma y normaliza datos para el warehouse"""
    
    def normalize_dates(self, df: pd.DataFrame, date_columns: List[str]) -> pd.DataFrame:
        """Normaliza columnas de fecha a formato datetime"""
        result = df.copy()
        for col in date_columns:
            if col in result.columns:
                result[col] = pd.to_datetime(result[col], errors='coerce')
        return result
    
    def normalize_numerics(self, df: pd.DataFrame, numeric_columns: List[str]) -> pd.DataFrame:
        """Normaliza columnas numéricas"""
        result = df.copy()
        for col in numeric_columns:
            if col in result.columns:
                # Remove commas, percentages, etc.
                result[col] = result[col].astype(str).str.replace(',', '')
                result[col] = result[col].str.replace('%', '')
                result[col] = pd.to_numeric(result[col], errors='coerce')
        return result
    
    def rename_columns(self, df: pd.DataFrame, mapping: Dict[str, str]) -> pd.DataFrame:
        """Renombra columnas según mapping"""
        return df.rename(columns=mapping)
    
    def add_dim_tiempo(self, df: pd.DataFrame, date_column: str) -> pd.DataFrame:
        """Agrega dimensiones de tiempo (año, mes, trimestre, etc.)"""
        result = df.copy()
        if date_column in result.columns:
            dates = pd.to_datetime(result[date_column], errors='coerce')
            result['año'] = dates.dt.year
            result['mes'] = dates.dt.month
            result['trimestre'] = dates.dt.quarter
            result['dia_semana'] = dates.dt.dayofweek
        return result
