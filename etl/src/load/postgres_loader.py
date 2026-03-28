"""
PostgreSQL loader with idempotency support.
"""
from sqlalchemy import create_engine, text, Table, MetaData, insert
from sqlalchemy.orm import sessionmaker, Session
from typing import List, Dict, Any, Optional
import pandas as pd
from datetime import datetime


class PostgresLoader:
    """Loader for PostgreSQL with idempotent inserts."""
    
    def __init__(self, connection_string: str, batch_size: int = 1000):
        self.engine = create_engine(connection_string)
        self.Session = sessionmaker(bind=self.engine)
        self.batch_size = batch_size
    
    def load(
        self,
        df: pd.DataFrame,
        table_name: str,
        unique_keys: List[str],
        etl_batch_id: int,
        if_exists: str = 'append'
    ) -> Dict[str, int]:
        """
        Load DataFrame into PostgreSQL table with idempotent upsert.
        
        Args:
            df: DataFrame to load
            table_name: Target table name
            unique_keys: Columns that define unique constraint
            etl_batch_id: ETL batch ID for traceability
            if_exists: 'append' or 'replace'
        
        Returns:
            Dict with counts: inserted, updated, total
        """
        
        records_inserted = 0
        records_updated = 0
        
        # Add metadata columns
        df = df.copy()
        df['etl_batch_id'] = etl_batch_id
        df['created_at'] = datetime.now()
        
        # Get table metadata
        metadata = MetaData()
        table = Table(table_name, metadata, autoload_with=self.engine)
        
        with self.Session() as session:
            for start_idx in range(0, len(df), self.batch_size):
                batch = df.iloc[start_idx:start_idx + self.batch_size]
                
                # Prepare upsert statement
                stmt = insert(table).values(batch.to_dict('records'))
                
                # Build update dict for conflict
                update_dict = {
                    c.name: c 
                    for c in stmt.excluded 
                    if c.name not in unique_keys + ['id', 'created_at']
                }
                
                # Add etl_batch_id and updated_at to update
                if 'etl_batch_id' in update_dict:
                    update_dict['etl_batch_id'] = stmt.excluded.c.etl_batch_id
                if 'updated_at' in [c.name for c in table.columns]:
                    update_dict['updated_at'] = datetime.now()
                
                # Create upsert
                stmt = stmt.on_conflict_do_update(
                    index_elements=unique_keys,
                    set_=update_dict
                )
                
                result = session.execute(stmt)
                session.commit()
                
                # PostgreSQL doesn't return row counts for upsert
                # Assume all rows were affected
                records_inserted += len(batch)
        
        return {
            'inserted': records_inserted - records_updated,
            'updated': records_updated,
            'total': len(df)
        }
    
    def bulk_load(
        self,
        df: pd.DataFrame,
        table_name: str,
        if_exists: str = 'append'
    ) -> int:
        """
        Simple bulk load without upsert.
        
        Returns:
            Number of rows inserted
        """
        
        # Add created_at if not present
        if 'created_at' not in df.columns:
            df['created_at'] = datetime.now()
        
        # Load using pandas to_sql
        df.to_sql(
            table_name,
            self.engine,
            if_exists=if_exists,
            index=False,
            method='multi',
            chunksize=self.batch_size
        )
        
        return len(df)
    
    def execute_sql(self, sql: str, params: Dict = None) -> pd.DataFrame:
        """Execute raw SQL and return results."""
        
        with self.engine.connect() as conn:
            result = conn.execute(text(sql), params or {})
            if result.returns_rows:
                return pd.DataFrame(result.fetchall(), columns=result.keys())
            return pd.DataFrame()
    
    def begin(self) -> Session:
        """Begin a new session."""
        return self.Session()
    
    def close(self):
        """Close engine."""
        self.engine.dispose()
