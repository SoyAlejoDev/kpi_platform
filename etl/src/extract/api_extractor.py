"""
REST API data extractor.
"""
import requests
import pandas as pd
from typing import Dict, Any, Optional, List
from .base import BaseExtractor, ExtractionResult


class APIExtractor(BaseExtractor):
    """Extractor for REST APIs."""
    
    def __init__(self, config: Dict[str, Any]):
        super().__init__(config)
        self.base_url = config.get('base_url', '')
        self.auth = config.get('auth')  # {'type': 'bearer', 'token': 'xxx'}
        self.headers = config.get('headers', {})
        self.timeout = config.get('timeout', 30)
    
    def extract(self, endpoint: str, params: Dict = None, method: str = 'GET', 
                json_data: Dict = None, **kwargs) -> ExtractionResult:
        """Extract data from REST API endpoint."""
        
        url = f"{self.base_url}{endpoint}"
        
        # Prepare request
        request_kwargs = {
            'url': url,
            'params': params,
            'headers': self.headers,
            'timeout': self.timeout,
            'auth': self._get_auth(),
        }
        
        if method.upper() == 'POST':
            request_kwargs['json'] = json_data
        
        # Make request
        response = requests.request(method, **request_kwargs)
        response.raise_for_status()
        
        # Parse response
        data = response.json()
        df = self._normalize_to_dataframe(data)
        
        return ExtractionResult(
            data=df,
            source_name=url,
            record_count=len(df),
            metadata={
                'status_code': response.status_code,
                'endpoint': endpoint
            }
        )
    
    def extract_paginated(self, endpoint: str, params: Dict = None,
                         page_param: str = 'page', 
                         max_pages: int = 100) -> ExtractionResult:
        """Extract paginated data from API."""
        
        all_data = []
        current_page = 1
        
        while current_page <= max_pages:
            p = params.copy() if params else {}
            p[page_param] = current_page
            
            try:
                result = self.extract(endpoint, params=p)
                if result.data.empty:
                    break
                    
                all_data.append(result.data)
                current_page += 1
                
            except requests.exceptions.HTTPError:
                break
        
        if all_data:
            combined_df = pd.concat(all_data, ignore_index=True)
        else:
            combined_df = pd.DataFrame()
        
        return ExtractionResult(
            data=combined_df,
            source_name=endpoint,
            record_count=len(combined_df),
            metadata={'pages': current_page - 1}
        )
    
    def _normalize_to_dataframe(self, data: Any) -> pd.DataFrame:
        """Normalize API response to DataFrame."""
        
        if isinstance(data, list):
            return pd.json_normalize(data)
        elif isinstance(data, dict):
            if 'data' in data:
                return pd.json_normalize(data['data'])
            elif 'results' in data:
                return pd.json_normalize(data['results'])
            else:
                return pd.DataFrame([data])
        else:
            return pd.DataFrame()
    
    def _get_auth(self):
        """Get authentication handler."""
        if not self.auth:
            return None
            
        auth_type = self.auth.get('type', '').lower()
        
        if auth_type == 'bearer':
            return requests.auth.HTTPBearerAuth(self.auth['token'])
        elif auth_type == 'basic':
            return requests.auth.HTTPBasicAuth(
                self.auth.get('username'),
                self.auth.get('password')
            )
        elif auth_type == 'api_key':
            return None  # API key is added to headers
        
        return None
