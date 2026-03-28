"""
Base validator using Pandera.
"""
import pandera as pa
from pandera import DataFrameSchema
from dataclasses import dataclass
from typing import List, Dict, Any
import pandas as pd


@dataclass
class ValidationResult:
    """Result from a validation operation."""
    is_valid: bool
    errors: List[str]
    warnings: List[str]
    validated_data: pd.DataFrame
    schema_name: str


class BaseValidator:
    """Base class for data validation."""
    
    def __init__(self, schema: DataFrameSchema = None):
        self.schema = schema
    
    def validate(self, df: pd.DataFrame, schema: DataFrameSchema = None) -> ValidationResult:
        """Validate DataFrame against schema."""
        
        schema_to_use = schema or self.schema
        
        if not schema_to_use:
            # No schema - return as valid with warnings
            return ValidationResult(
                is_valid=True,
                errors=[],
                warnings=["No schema provided - skipping validation"],
                validated_data=df,
                schema_name="none"
            )
        
        try:
            validated_df = schema_to_use.validate(df)
            
            return ValidationResult(
                is_valid=True,
                errors=[],
                warnings=self._check_warnings(df),
                validated_data=validated_df,
                schema_name=schema_to_use.name or "unknown"
            )
            
        except pa.errors.SchemaErrors as e:
            return ValidationResult(
                is_valid=False,
                errors=[str(err) for err in e.errors],
                warnings=self._check_warnings(df),
                validated_data=df,  # Return original data on failure
                schema_name=schema_to_use.name or "unknown"
            )
    
    def _check_warnings(self, df: pd.DataFrame) -> List[str]:
        """Check for warnings that don't fail validation."""
        
        warnings = []
        
        # Check for null values
        null_counts = df.isnull().sum()
        for col, count in null_counts.items():
            if count > 0:
                pct = (count / len(df)) * 100
                warnings.append(
                    f"Column '{col}': {count} null values ({pct:.1f}%)"
                )
        
        # Check for duplicate rows
        duplicates = df.duplicated().sum()
        if duplicates > 0:
            warnings.append(f"{duplicates} duplicate rows found")
        
        return warnings


class ValidationRunner:
    """Run multiple validations."""
    
    def __init__(self):
        self.validators: List[BaseValidator] = []
    
    def add_validator(self, validator: BaseValidator):
        """Add a validator to the chain."""
        self.validators.append(validator)
    
    def validate(self, df: pd.DataFrame) -> Dict[str, ValidationResult]:
        """Run all validators and return results."""
        
        results = {}
        
        for i, validator in enumerate(self.validators):
            result = validator.validate(df)
            results[f"validator_{i}"] = result
            
            # Stop if validation fails
            if not result.is_valid:
                break
        
        return results
    
    def is_valid(self, results: Dict[str, ValidationResult]) -> bool:
        """Check if all validations passed."""
        
        return all(r.is_valid for r in results.values())
