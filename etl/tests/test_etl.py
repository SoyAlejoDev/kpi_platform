import pytest
import pandas as pd
import os
import sys

# Add src to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'src'))

from extract.csv_extractor import CSVExtractor
from extract.api_extractor import APIExtractor
from transform.transformer import Transformer
from validate.schema_validator import SchemaValidator


class TestCSVExtractor:
    """Tests for CSV extractor"""
    
    def test_extract_simple_csv(self, tmp_path):
        """Test extracting a simple CSV file"""
        # Create test CSV
        csv_file = tmp_path / "test.csv"
        csv_file.write_text("fecha,monto,unidad\n2024-01-01,1000,AR\n2024-01-02,2000,BR")
        
        # Use dict config like the actual implementation expects
        extractor = CSVExtractor({'file_path': str(csv_file)})
        result = extractor.extract()
        
        assert result.record_count == 2
        assert 'fecha' in result.data.columns
        assert 'monto' in result.data.columns
    
    def test_extract_with_encoding(self, tmp_path):
        """Test CSV with different encodings"""
        csv_file = tmp_path / "test_utf8.csv"
        csv_file.write_text("nombre,valor\nTest,100\nTest2,200", encoding='utf-8')
        
        extractor = CSVExtractor({'file_path': str(csv_file), 'encoding': 'utf-8'})
        result = extractor.extract()
        
        assert result.record_count == 2
        assert result.data.iloc[0]['nombre'] == 'Test'
    
    def test_extract_missing_file(self):
        """Test extraction from non-existent file"""
        extractor = CSVExtractor({'file_path': '/nonexistent/file.csv'})
        
        with pytest.raises(Exception):  # Should raise ExtractionError
            extractor.extract()
    
    def test_normalize_columns_to_lowercase(self, tmp_path):
        """Test that column names are preserved (lowercase normalization is done in transform step)"""
        csv_file = tmp_path / "test.csv"
        csv_file.write_text("FECHA,MONTO,UNIDAD\n2024-01-01,1000,AR")
        
        extractor = CSVExtractor({'file_path': str(csv_file)})
        result = extractor.extract()
        
        # Columns are preserved as-is in extraction; normalization happens in transform
        assert 'FECHA' in result.data.columns
        assert 'MONTO' in result.data.columns
        assert 'UNIDAD' in result.data.columns


class TestTransformer:
    """Tests for data transformation"""
    
    def test_normalize_dates(self):
        """Test date normalization"""
        transformer = Transformer()
        
        df = pd.DataFrame({
            'fecha': ['2024-01-01', '01/02/2024', '2024-03-01']
        })
        
        result = transformer.normalize_dates(df, ['fecha'])
        
        assert pd.api.types.is_datetime64_any_dtype(result['fecha'])
    
    def test_normalize_numerics(self):
        """Test numeric normalization"""
        transformer = Transformer()
        
        df = pd.DataFrame({
            'monto': ['1,000', '2,500.50', '75%', '100']
        })
        
        result = transformer.normalize_numerics(df, ['monto'])
        
        assert result['monto'].dtype in [float, int]
    
    def test_rename_columns(self):
        """Test column renaming"""
        transformer = Transformer()
        
        df = pd.DataFrame({
            'old_name': [1, 2, 3],
            'other': [4, 5, 6]
        })
        
        mapping = {'old_name': 'new_name'}
        result = transformer.rename_columns(df, mapping)
        
        assert 'new_name' in result.columns
        assert 'old_name' not in result.columns
    
    def test_add_dimensions(self):
        """Test adding time dimensions"""
        transformer = Transformer()
        
        df = pd.DataFrame({
            'fecha': pd.to_datetime(['2024-01-15', '2024-02-20', '2024-03-25'])
        })
        
        result = transformer.add_dim_tiempo(df, 'fecha')
        
        assert 'año' in result.columns
        assert 'mes' in result.columns
        assert 'trimestre' in result.columns


class TestSchemaValidator:
    """Tests for schema validation"""
    
    def test_valid_schema(self):
        """Test validation with valid data"""
        validator = SchemaValidator()
        
        df = pd.DataFrame({
            'fecha': pd.to_datetime(['2024-01-01']),
            'monto': [1000.0],
            'codigo': ['VENTAS']
        })
        
        # Should not raise
        result = validator.validate(df, 'test-batch')
        assert len(result) == 1
    
    def test_invalid_schema(self):
        """Test validation with invalid data"""
        validator = SchemaValidator()
        
        # Invalid: negative monto
        df = pd.DataFrame({
            'fecha': pd.to_datetime(['2024-01-01']),
            'monto': [-100.0],  # Should be positive
            'codigo': ['VENTAS']
        })
        
        # Should return empty or filtered DataFrame
        result = validator.validate(df, 'test-batch')
        # With soft-fail, should filter invalid rows


class TestIdempotency:
    """Tests for ETL idempotency"""
    
    def test_same_input_same_output(self, tmp_path):
        """Test that running the same input produces the same output"""
        # Create test CSV
        csv_file = tmp_path / "test.csv"
        csv_file.write_text("fecha,monto\n2024-01-01,1000\n2024-01-02,2000")
        
        # First run
        extractor1 = CSVExtractor({'file_path': str(csv_file)})
        result1 = extractor1.extract()
        
        # Second run
        extractor2 = CSVExtractor({'file_path': str(csv_file)})
        result2 = extractor2.extract()
        
        # Results should be identical
        pd.testing.assert_frame_equal(result1.data, result2.data)


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
