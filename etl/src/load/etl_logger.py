"""
ETL Logger for tracking executions.
"""
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from datetime import datetime
from typing import Dict, Any, Optional


class ETLLogger:
    """Logger for ETL execution tracking."""
    
    def __init__(self, connection_string: str):
        self.engine = create_engine(connection_string)
        self.Session = sessionmaker(bind=self.engine)
        self.batch_id: Optional[int] = None
    
    def start_batch(
        self,
        nombre_proceso: str,
        fuente_datos: str = None,
        metadata: Dict = None
    ) -> int:
        """Start a new ETL batch."""
        
        from sqlalchemy import text
        
        with self.engine.connect() as conn:
            result = conn.execute(
                text("""
                    INSERT INTO etl_log 
                    (nombre_proceso, fuente_datos, fecha_inicio, estado, metadata)
                    VALUES (:proceso, :fuente, NOW(), 'RUNNING', :metadata)
                    RETURNING id
                """),
                {
                    'proceso': nombre_proceso,
                    'fuente': fuente_datos or 'unknown',
                    'metadata': str(metadata or {})
                }
            )
            self.batch_id = result.fetchone()[0]
            conn.commit()
        
        return self.batch_id
    
    def complete_batch(
        self,
        registros_leidos: int = 0,
        registros_insertados: int = 0,
        registros_actualizados: int = 0,
        warnings: str = None
    ):
        """Mark batch as completed."""
        
        from sqlalchemy import text
        
        if not self.batch_id:
            raise ValueError("No active batch")
        
        with self.engine.connect() as conn:
            conn.execute(
                text("""
                    UPDATE etl_log 
                    SET fecha_fin = NOW(),
                        registros_leidos = :leidos,
                        registros_insertados = :insertados,
                        registros_actualizados = :actualizados,
                        warnings = :warnings,
                        estado = 'COMPLETED'
                    WHERE id = :id
                """),
                {
                    'leidos': registros_leidos,
                    'insertados': registros_insertados,
                    'actualizados': registros_actualizados,
                    'warnings': warnings,
                    'id': self.batch_id
                }
            )
            conn.commit()
    
    def fail_batch(self, error: str):
        """Mark batch as failed."""
        
        from sqlalchemy import text
        
        if not self.batch_id:
            raise ValueError("No active batch")
        
        with self.engine.connect() as conn:
            conn.execute(
                text("""
                    UPDATE etl_log 
                    SET fecha_fin = NOW(),
                        errores = :error,
                        estado = 'FAILED'
                    WHERE id = :id
                """),
                {
                    'error': error,
                    'id': self.batch_id
                }
            )
            conn.commit()
    
    def get_batch_status(self, batch_id: int) -> Dict[str, Any]:
        """Get status of a batch."""
        
        from sqlalchemy import text
        
        with self.engine.connect() as conn:
            result = conn.execute(
                text("SELECT * FROM etl_log WHERE id = :id"),
                {'id': batch_id}
            )
            row = result.fetchone()
            
            if row:
                return dict(row._mapping)
            return None
    
    def close(self):
        """Close connection."""
        self.engine.dispose()
