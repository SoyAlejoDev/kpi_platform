"""
ETL Pipeline main module.
"""
from dataclasses import dataclass
from typing import Dict, Any, Optional
import pandas as pd
from loguru import logger

from .extract.base import BaseExtractor, ExtractionResult
from .validate.base import BaseValidator, ValidationResult
from .load.postgres_loader import PostgresLoader
from .load.etl_logger import ETLLogger


@dataclass
class PipelineConfig:
    """Configuration for ETL pipeline."""
    db_connection_string: str
    etl_batch_size: int = 1000
    log_level: str = "INFO"


class ETLPipeline:
    """Main ETL Pipeline class."""
    
    def __init__(self, config: PipelineConfig):
        self.config = config
        self.loader = PostgresLoader(config.db_connection_string, config.etl_batch_size)
        self.logger = ETLLogger(config.db_connection_string)
        
        # Set log level
        logger.remove()
        logger.add(
            "logs/etl_{time}.log",
            rotation="1 day",
            retention="30 days",
            level=config.log_level
        )
        logger.add(
            lambda msg: print(msg),
            level=config.log_level
        )
    
    def run(
        self,
        extractor: BaseExtractor,
        validator: Optional[BaseValidator],
        target_table: str,
        unique_keys: list[str],
        source_name: str = "unknown",
        extract_params: Dict = None,
        **kwargs
    ) -> Dict[str, Any]:
        """
        Run the full ETL pipeline.
        
        Args:
            extractor: Data extractor instance
            validator: Data validator instance (optional)
            target_table: Target table in PostgreSQL
            unique_keys: Columns for upsert
            source_name: Name of data source
            extract_params: Parameters for extractor
            **kwargs: Additional parameters
        
        Returns:
            Dict with execution results
        """
        
        logger.info(f"Starting ETL pipeline for {source_name}")
        
        # Start ETL batch
        batch_id = self.logger.start_batch(
            nombre_proceso=f"etl_{source_name}",
            fuente_datos=source_name
        )
        
        try:
            # EXTRACT
            logger.info("Phase: EXTRACT")
            extract_params = extract_params or {}
            extraction_result: ExtractionResult = extractor.extract(**extract_params)
            logger.info(f"Extracted {extraction_result.record_count} records")
            
            # VALIDATE
            if validator:
                logger.info("Phase: VALIDATE")
                validation_result: ValidationResult = validator.validate(extraction_result.data)
                
                if not validation_result.is_valid:
                    raise ValueError(f"Validation failed: {validation_result.errors}")
                
                if validation_result.warnings:
                    logger.warning(f"Validation warnings: {validation_result.warnings}")
                
                data_to_load = validation_result.validated_data
            else:
                data_to_load = extraction_result.data
            
            # LOAD
            logger.info("Phase: LOAD")
            load_result = self.loader.load(
                df=data_to_load,
                table_name=target_table,
                unique_keys=unique_keys,
                etl_batch_id=batch_id
            )
            
            # Complete batch
            self.logger.complete_batch(
                registros_leidos=extraction_result.record_count,
                registros_insertados=load_result.get('inserted', 0),
                registros_actualizados=load_result.get('updated', 0)
            )
            
            logger.info(f"Pipeline completed successfully. Loaded {load_result['total']} records")
            
            return {
                'status': 'SUCCESS',
                'batch_id': batch_id,
                'records_extracted': extraction_result.record_count,
                'records_loaded': load_result['total'],
                'metadata': extraction_result.metadata
            }
            
        except Exception as e:
            logger.error(f"Pipeline failed: {str(e)}")
            self.logger.fail_batch(str(e))
            
            return {
                'status': 'FAILED',
                'batch_id': batch_id,
                'error': str(e)
            }
    
    def close(self):
        """Close connections."""
        self.loader.close()
        self.logger.close()
