"""
CSV data extractor.
"""
import pandas as pd
from pathlib import Path
from typing import Dict, Any, Optional
from .base import BaseExtractor, ExtractionResult


class CSVExtractor(BaseExtractor):
    """Extractor for CSV files."""
    
    def __init__(self, config: Dict[str, Any]):
        super().__init__(config)
        self.file_path = config.get('file_path')
        self.delimiter = config.get('delimiter', ',')
        self.encoding = config.get('encoding', 'utf-8')
        self.columns = config.get('columns', None)
        self.skip_rows = config.get('skip_rows', 0)
    
    def extract(self, file_path: Optional[str] = None, **kwargs) -> ExtractionResult:
        """Extract data from CSV file."""
        
        path = file_path or self.file_path
        
        if not path:
            raise ValueError("No file_path provided")
        
        # Read CSV
        df = pd.read_csv(
            path,
            delimiter=self.delimiter,
            encoding=self.encoding,
            usecols=self.columns,
            skiprows=self.skip_rows,
            **self.config.get('read_options', {})
        )
        
        return ExtractionResult(
            data=df,
            source_name=str(path),
            record_count=len(df),
            metadata={
                'columns': list(df.columns),
                'dtypes': df.dtypes.astype(str).to_dict()
            }
        )
    
    def extract_from_directory(self, directory: str, pattern: str = "*.csv") -> list[ExtractionResult]:
        """Extract all CSV files from a directory."""
        
        path = Path(directory)
        results = []
        
        for file_path in path.glob(pattern):
            result = self.extract(str(file_path))
            results.append(result)
        
        return results
