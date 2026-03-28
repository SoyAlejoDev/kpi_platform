"""
Database extractor using SQLAlchemy.
"""
import pandas as pd
from sqlalchemy import create_engine, text
from sqlalchemy.engine import Engine
from typing import Dict, Any, Optional
from .base import BaseExtractor, ExtractionResult


class DatabaseExtractor(BaseExtractor):
    """Extractor for relational databases."""
    
    def __init__(self, config: Dict[str, Any]):
        super().__init__(config)
        self.connection_string = config.get('connection_string')
        self.engine: Optional[Engine] = None
    
    def connect(self):
        """Create connection to database."""
        self.engine = create_engine(self.connection_string)
        return self
    
    def extract(self, query: str = None, table: str = None, 
                chunksize: int = None, **kwargs) -> ExtractionResult:
        """Extract data from database."""
        
        if not self.engine:
            self.connect()
        
        if query:
            # Custom query
            if chunksize:
                # Read in chunks for large queries
                chunks = []
                for chunk in pd.read_sql(query, self.engine, chunksize=chunksize):
                    chunks.append(chunk)
                df = pd.concat(chunks, ignore_index=True) if chunks else pd.DataFrame()
            else:
                df = pd.read_sql(query, self.engine)
            source = "custom_query"
        elif table:
            # Full table
            df = pd.read_sql_table(table, self.engine)
            source = table
        else:
            raise ValueError("Must specify 'query' or 'table'")
        
        return ExtractionResult(
            data=df,
            source_name=source,
            record_count=len(df),
            metadata={
                'query': query or f"SELECT * FROM {table}",
                'columns': list(df.columns)
            }
        )
    
    def extract_with_params(self, query: str, params: Dict) -> ExtractionResult:
        """Extract with query parameters."""
        
        if not self.engine:
            self.connect()
        
        with self.engine.connect() as conn:
            result = conn.execute(text(query), params)
            df = pd.DataFrame(result.fetchall(), columns=result.keys())
        
        return ExtractionResult(
            data=df,
            source_name="parameterized_query",
            record_count=len(df),
            metadata={'query': query, 'params': params}
        )
    
    def get_table_columns(self, table: str) -> list[str]:
        """Get column names for a table."""
        
        if not self.engine:
            self.connect()
        
        query = f"SELECT column_name FROM information_schema.columns WHERE table_name = '{table}'"
        df = pd.read_sql(query, self.engine)
        
        return df['column_name'].tolist()
    
    def get_tables(self, schema: str = None) -> list[str]:
        """Get list of tables in database."""
        
        if not self.engine:
            self.connect()
        
        query = """
            SELECT table_name 
            FROM information_schema.tables 
            WHERE table_schema = :schema 
            AND table_type = 'BASE TABLE'
        """
        
        df = pd.read_sql(text(query), self.engine, params={'schema': schema or 'public'})
        
        return df['table_name'].tolist()
    
    def close(self):
        """Close database connection."""
        if self.engine:
            self.engine.dispose()
