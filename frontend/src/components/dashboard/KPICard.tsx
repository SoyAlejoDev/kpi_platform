import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card } from '../common/Card';
import { cn } from '@/utils/cn';

interface KPICardProps {
  title: string;
  value: string | number;
  previousValue?: number;
  unit?: string;
  trend?: 'up' | 'down' | 'neutral';
  trendValue?: number;
  target?: number;
  isLoading?: boolean;
  onClick?: () => void;
  className?: string;
}

export const KPICard: React.FC<KPICardProps> = ({
  title,
  value,
  previousValue,
  unit = '',
  trend,
  trendValue,
  target,
  isLoading = false,
  onClick,
  className
}) => {
  const formatValue = (val: string | number) => {
    if (typeof val === 'number') {
      return val.toLocaleString('es-AR', {
        maximumFractionDigits: 2
      });
    }
    return val;
  };

  const getTrendIcon = () => {
    if (trend === 'up') return <TrendingUp className="w-4 h-4" />;
    if (trend === 'down') return <TrendingDown className="w-4 h-4" />;
    return <Minus className="w-4 h-4" />;
  };

  const getTrendColor = () => {
    if (trend === 'up') return 'text-green-600';
    if (trend === 'down') return 'text-red-600';
    return 'text-gray-600';
  };

  return (
    <Card
      className={cn(
        'hover:shadow-md transition-shadow',
        onClick && 'cursor-pointer',
        className
      )}
      onClick={onClick}
    >
      {isLoading ? (
        <div className="animate-pulse">
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-2" />
          <div className="h-8 bg-gray-200 rounded w-3/4" />
        </div>
      ) : (
        <>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          
          <div className="flex items-end gap-2 mt-1">
            <span className="text-3xl font-bold text-gray-900">
              {formatValue(value)}
              {unit && <span className="text-lg font-normal text-gray-500 ml-1">{unit}</span>}
            </span>
          </div>
          
          {(trend || trendValue !== undefined) && (
            <div className={cn('flex items-center gap-1 mt-2 text-sm', getTrendColor())}>
              {getTrendIcon()}
              <span>{trendValue !== undefined ? `${trendValue.toFixed(1)}%` : 'Sin cambio'}</span>
              {previousValue !== undefined && (
                <span className="text-gray-400 ml-1">vs. período anterior</span>
              )}
            </div>
          )}
          
          {target !== undefined && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Meta</span>
                <span>{formatValue(target)}{unit}</span>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={cn(
                    'h-full rounded-full transition-all',
                    (value as number) >= target ? 'bg-green-500' : 'bg-blue-500'
                  )}
                  style={{
                    width: `${Math.min(((value as number) / target) * 100, 100)}%`
                  }}
                />
              </div>
            </div>
          )}
        </>
      )}
    </Card>
  );
};
