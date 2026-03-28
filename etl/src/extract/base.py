"""
Base classes for ETL extractors.
"""
from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any, Dict, Optional
import pandas as pd


@dataclass
class ExtractionResult:
    """Result from an extraction operation."""
    data: pd.DataFrame
    source_name: str
    record_count: int
    metadata: Dict[str, Any]


class BaseExtractor(ABC):
    """Abstract base class for data extractors."""
    
    def __init__(self, config: Dict[str, Any]):
        self.config = config
        self.logger = None
    
    @abstractmethod
    def extract(self, **kwargs) -> ExtractionResult:
        """Extract data from the source."""
        pass
    
    def validate_connection(self) -> bool:
        """Validate connection to the source."""
        return True


class ExtractorFactory:
    """Factory for creating extractors."""
    
    _extractors = {}
    
    @classmethod
    def register(cls, name: str, extractor_class: type):
        """Register an extractor class."""
        cls._extractors[name] = extractor_class
    
    @classmethod
    def create(cls, source_type: str, config: Dict[str, Any]) -> BaseExtractor:
        """Create an extractor instance."""
        if source_type not in cls._extractors:
            raise ValueError(f"Unknown extractor: {source_type}")
        return cls._extractors[source_type](config)
