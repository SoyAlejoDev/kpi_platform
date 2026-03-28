# KPI Platform - Componentes del Frontend

## 1. Estructura del Proyecto

```
frontend/
├── src/
│   ├── __init__.py
│   ├── main.tsx                 # Punto de entrada
│   ├── App.tsx                  # Componente raíz
│   ├── components/
│   │   ├── __init__.py
│   │   ├── common/              # Componentes compartidos
│   │   │   ├── Button.tsx
│   │   │   ├── Card.tsx
│   │   │   ├── Input.tsx
│   │   │   ├── Modal.tsx
│   │   │   ├── Spinner.tsx
│   │   │   ├── Table.tsx
│   │   │   └── Toast.tsx
│   │   ├── layout/              # Componentes de layout
│   │   │   ├── Header.tsx
│   │   │   ├── Sidebar.tsx
│   │   │   ├── Footer.tsx
│   │   │   └── Layout.tsx
│   │   ├── auth/               # Componentes de autenticación
│   │   │   ├── LoginForm.tsx
│   │   │   ├── RegisterForm.tsx
│   │   │   └── ProtectedRoute.tsx
│   │   ├── dashboard/          # Componentes del dashboard
│   │   │   ├── DashboardGrid.tsx
│   │   │   ├── KPICard.tsx
│   │   │   ├── DateRangePicker.tsx
│   │   │   ├── UnitFilter.tsx
│   │   │   └── ExportButton.tsx
│   │   └── charts/             # Componentes de gráficos
│   │       ├── LineChart.tsx
│   │       ├── BarChart.tsx
│   │       ├── PieChart.tsx
│   │       ├── AreaChart.tsx
│   │       └── ChartContainer.tsx
│   ├── pages/
│   │   ├── __init__.py
│   │   ├── Login.tsx
│   │   ├── Dashboard.tsx
│   │   ├── KPIManagement.tsx
│   │   ├── ETLHistory.tsx
│   │   └── Settings.tsx
│   ├── hooks/
│   │   ├── __init__.py
│   │   ├── useAuth.ts
│   │   ├── useKPIs.ts
│   │   ├── useETL.ts
│   │   └── useChartData.ts
│   ├── store/
│   │   ├── __init__.py
│   │   ├── authStore.ts         # Zustand store
│   │   ├── kpiStore.ts
│   │   └── filterStore.ts
│   ├── services/
│   │   ├── __init__.py
│   │   ├── api.ts               # Axios instance
│   │   ├── authService.ts
│   │   ├── kpiService.ts
│   │   └── etlService.ts
│   ├── types/
│   │   ├── __init__.py
│   │   ├── auth.ts
│   │   ├── kpi.ts
│   │   └── etl.ts
│   ├── utils/
│   │   ├── __init__.py
│   │   ├── formatters.ts        # formatCurrency, formatDate, etc.
│   │   └── validators.ts
│   └── styles/
│       └── globals.css
├── public/
│   └── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── tailwind.config.js
├── postcss.config.js
└── Dockerfile
```

---

## 2. Componentes Base

### 2.1 Button

```tsx
// src/components/common/Button.tsx
import React from 'react';
import { cn } from '@/utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  leftIcon,
  rightIcon,
  className,
  disabled,
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium rounded-lg transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2';
  
  const variants = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
    secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300 focus:ring-gray-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500',
    ghost: 'bg-transparent text-gray-600 hover:bg-gray-100 focus:ring-gray-500'
  };
  
  const sizes = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-base',
    lg: 'px-6 py-3 text-lg'
  };

  return (
    <button
      className={cn(
        baseStyles,
        variants[variant],
        sizes[size],
        (disabled || isLoading) && 'opacity-50 cursor-not-allowed',
        className
      )}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <Spinner size="sm" className="mr-2" />
      ) : leftIcon ? (
        <span className="mr-2">{leftIcon}</span>
      ) : null}
      {children}
      {rightIcon && <span className="ml-2">{rightIcon}</span>}
    </button>
  );
};
```

---

### 2.2 Card

```tsx
// src/components/common/Card.tsx
import React from 'react';
import { cn } from '@/utils/cn';

interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string;
  subtitle?: string;
  headerAction?: React.ReactNode;
  noPadding?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  title,
  subtitle,
  headerAction,
  noPadding = false,
  className,
  ...props
}) => {
  return (
    <div
      className={cn(
        'bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden',
        className
      )}
      {...props}
    >
      {(title || headerAction) && (
        <div className="px-6 py-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            {title && <h3 className="text-lg font-semibold text-gray-900">{title}</h3>}
            {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
          </div>
          {headerAction && <div>{headerAction}</div>}
        </div>
      )}
      <div className={cn('p-6', noPadding && 'p-0')}>
        {children}
      </div>
    </div>
  );
};
```

---

### 2.3 Input

```tsx
// src/components/common/Input.tsx
import React, { forwardRef } from 'react';
import { cn } from '@/utils/cn';

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, hint, leftIcon, rightIcon, className, ...props }, ref) => {
    return (
      <div className="w-full">
        {label && (
          <label className="block text-sm font-medium text-gray-700 mb-1.5">
            {label}
          </label>
        )}
        <div className="relative">
          {leftIcon && (
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <span className="text-gray-400">{leftIcon}</span>
            </div>
          )}
          <input
            ref={ref}
            className={cn(
              'w-full px-4 py-2.5 rounded-lg border border-gray-300 bg-white text-gray-900',
              'placeholder:text-gray-400',
              'focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent',
              'disabled:bg-gray-50 disabled:cursor-not-allowed',
              error && 'border-red-500 focus:ring-red-500',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              className
            )}
            {...props}
          />
          {rightIcon && (
            <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
              <span className="text-gray-400">{rightIcon}</span>
            </div>
          )}
        </div>
        {error && <p className="mt-1.5 text-sm text-red-600">{error}</p>}
        {hint && !error && <p className="mt-1.5 text-sm text-gray-500">{hint}</p>}
      </div>
    );
  }
);

Input.displayName = 'Input';
```

---

### 2.4 Modal

```tsx
// src/components/common/Modal.tsx
import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/utils/cn';
import { X } from 'lucide-react';
import { Button } from './Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showCloseButton?: boolean;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  showCloseButton = true
}) => {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-lg',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    full: 'max-w-[90vw]'
  };

  return createPortal(
    <div
      ref={overlayRef}
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === overlayRef.current && onClose()}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" />
      
      {/* Modal */}
      <div
        className={cn(
          'relative w-full bg-white rounded-xl shadow-xl animate-scale-in',
          sizes[size]
        )}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            {title && <h2 className="text-xl font-semibold text-gray-900">{title}</h2>}
            {showCloseButton && (
              <Button variant="ghost" size="sm" onClick={onClose}>
                <X className="w-5 h-5" />
              </Button>
            )}
          </div>
        )}
        
        {/* Content */}
        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
};
```

---

## 3. Componentes de Gráficos

### 3.1 Chart Container

```tsx
// src/components/charts/ChartContainer.tsx
import React from 'react';
import { cn } from '@/utils/cn';
import { Download, Maximize2 } from 'lucide-react';
import { Button } from '../common/Button';

interface ChartContainerProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onExport?: () => void;
  onExpand?: () => void;
  isLoading?: boolean;
  error?: string;
  className?: string;
}

export const ChartContainer: React.FC<ChartContainerProps> = ({
  title,
  subtitle,
  children,
  onExport,
  onExpand,
  isLoading = false,
  error,
  className
}) => {
  return (
    <div className={cn('bg-white rounded-xl shadow-sm border border-gray-200 p-6', className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          {subtitle && <p className="text-sm text-gray-500 mt-0.5">{subtitle}</p>}
        </div>
        <div className="flex items-center gap-2">
          {onExport && (
            <Button variant="ghost" size="sm" onClick={onExport} title="Exportar">
              <Download className="w-4 h-4" />
            </Button>
          )}
          {onExpand && (
            <Button variant="ghost" size="sm" onClick={onExpand} title="Expandir">
              <Maximize2 className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
      
      {/* Content */}
      <div className="relative min-h-[300px]">
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-white/80 z-10">
            <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
          </div>
        )}
        
        {error ? (
          <div className="flex items-center justify-center h-[300px] text-red-500">
            <p>Error al cargar el gráfico: {error}</p>
          </div>
        ) : (
          children
        )}
      </div>
    </div>
  );
};
```

---

### 3.2 Line Chart

```tsx
// src/components/charts/LineChart.tsx
import React from 'react';
import {
  LineChart as RechartsLineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine
} from 'recharts';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';

interface DataPoint {
  [key: string]: string | number | Date | null;
}

interface LineChartProps {
  data: DataPoint[];
  xKey: string;
  yKeys: { key: string; color: string; name: string; showGoal?: boolean }[];
  xAxisFormatter?: (value: string | Date) => string;
  yAxisFormatter?: (value: number) => string;
  showGrid?: boolean;
  showLegend?: boolean;
  showReferenceLine?: { key: string; value: number; label?: string };
  height?: number;
}

export const LineChart: React.FC<LineChartProps> = ({
  data,
  xKey,
  yKeys,
  xAxisFormatter = (v) => String(v),
  yAxisFormatter = (v) => String(v),
  showGrid = true,
  showLegend = true,
  showReferenceLine,
  height = 300
}) => {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsLineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
        {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />}
        <XAxis
          dataKey={xKey}
          tickFormatter={xAxisFormatter}
          stroke="#6B7280"
          fontSize={12}
          tickLine={false}
          axisLine={{ stroke: '#E5E7EB' }}
        />
        <YAxis
          tickFormatter={yAxisFormatter}
          stroke="#6B7280"
          fontSize={12}
          tickLine={false}
          axisLine={{ stroke: '#E5E7EB' }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#fff',
            border: '1px solid #E5E7EB',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
          }}
        />
        {showLegend && <Legend />}
        
        {yKeys.map((yKey) => (
          <Line
            key={yKey.key}
            type="monotone"
            dataKey={yKey.key}
            name={yKey.name}
            stroke={yKey.color}
            strokeWidth={2}
            dot={{ fill: yKey.color, strokeWidth: 2, r: 4 }}
            activeDot={{ r: 6, strokeWidth: 0 }}
          />
        ))}
        
        {showReferenceLine && (
          <ReferenceLine
            y={showReferenceLine.value}
            stroke="#EF4444"
            strokeDasharray="5 5"
            label={{
              value: showReferenceLine.label || String(showReferenceLine.value),
              position: 'right',
              fill: '#EF4444',
              fontSize: 12
            }}
          />
        )}
      </RechartsLineChart>
    </ResponsiveContainer>
  );
};
```

---

### 3.3 Bar Chart

```tsx
// src/components/charts/BarChart.tsx
import React from 'react';
import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  Cell,
  LabelList
} from 'recharts';

interface DataPoint {
  [key: string]: string | number | Date | null;
}

interface BarChartProps {
  data: DataPoint[];
  xKey: string;
  yKey: string;
  name?: string;
  color?: string;
  colors?: string[];
  layout?: 'horizontal' | 'vertical';
  showGrid?: boolean;
  showLegend?: boolean;
  showValues?: boolean;
  height?: number;
}

export const BarChart: React.FC<BarChartProps> = ({
  data,
  xKey,
  yKey,
  name,
  color = '#3B82F6',
  colors,
  layout = 'horizontal',
  showGrid = true,
  showLegend = false,
  showValues = true,
  height = 300
}) => {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart
        data={data}
        layout={layout}
        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
      >
        {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />}
        
        {layout === 'horizontal' ? (
          <>
            <XAxis
              dataKey={xKey}
              stroke="#6B7280"
              fontSize={12}
              tickLine={false}
            />
            <YAxis
              stroke="#6B7280"
              fontSize={12}
              tickLine={false}
            />
          </>
        ) : (
          <>
            <XAxis
              type="number"
              stroke="#6B7280"
              fontSize={12}
              tickLine={false}
            />
            <YAxis
              type="category"
              dataKey={xKey}
              stroke="#6B7280"
              fontSize={12}
              tickLine={false}
              width={100}
            />
          </>
        )}
        
        <Tooltip
          contentStyle={{
            backgroundColor: '#fff',
            border: '1px solid #E5E7EB',
            borderRadius: '8px'
          }}
        />
        {showLegend && <Legend />}
        
        <Bar
          dataKey={yKey}
          name={name}
          fill={color}
          radius={[4, 4, 0, 0]}
        >
          {showValues && (
            <LabelList
              dataKey={yKey}
              position="top"
              formatter={(value: number) => value.toLocaleString()}
              style={{ fontSize: 12, fill: '#6B7280' }}
            />
          )}
          {colors && data.map((_, index) => (
            <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
          ))}
        </Bar>
      </RechartsBarChart>
    </ResponsiveContainer>
  );
};
```

---

## 4. Componentes del Dashboard

### 4.1 KPI Card

```tsx
// src/components/dashboard/KPICard.tsx
import React from 'react';
import { cn } from '@/utils/cn';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { Card } from '../common/Card';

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
        'hover:shadow-md transition-shadow cursor-pointer',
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
                <span className="text-gray-400 ml-1">
                  vs. período anterior
                </span>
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
```

---

### 4.2 Date Range Picker

```tsx
// src/components/dashboard/DateRangePicker.tsx
import React, { useState } from 'react';
import { format, subDays, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { es } from 'date-fns/locale';
import { Calendar, ChevronDown } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from '../common/Button';

interface DateRange {
  startDate: Date;
  endDate: Date;
}

interface DateRangePickerProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
  className?: string;
}

const presets = [
  { label: 'Hoy', getValue: () => ({ startDate: new Date(), endDate: new Date() }) },
  { label: 'Ayer', getValue: () => ({ startDate: subDays(new Date(), 1), endDate: subDays(new Date(), 1) }) },
  { label: 'Últimos 7 días', getValue: () => ({ startDate: subDays(new Date(), 7), endDate: new Date() }) },
  { label: 'Últimos 30 días', getValue: () => ({ startDate: subDays(new Date(), 30), endDate: new Date() }) },
  { label: 'Este mes', getValue: () => ({ startDate: startOfMonth(new Date()), endDate: new Date() }) },
  { label: 'Mes pasado', getValue: () => ({ startDate: startOfMonth(subMonths(new Date(), 1)), endDate: endOfMonth(subMonths(new Date(), 1)) }) },
];

export const DateRangePicker: React.FC<DateRangePickerProps> = ({
  value,
  onChange,
  className
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activePreset, setActivePreset] = useState<string | null>(null);

  const handlePresetClick = (preset: typeof presets[0]) => {
    const newRange = preset.getValue();
    onChange(newRange);
    setActivePreset(preset.label);
    setIsOpen(false);
  };

  const formatDate = (date: Date) => {
    return format(date, 'dd MMM yyyy', { locale: es });
  };

  return (
    <div className={cn('relative', className)}>
      <Button
        variant="secondary"
        onClick={() => setIsOpen(!isOpen)}
        leftIcon={<Calendar className="w-4 h-4" />}
        rightIcon={<ChevronDown className={cn('w-4 h-4 transition-transform', isOpen && 'rotate-180')} />}
      >
        {activePreset || `${formatDate(value.startDate)} - ${formatDate(value.endDate)}`}
      </Button>
      
      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-lg border border-gray-200 z-20 p-2">
            <div className="space-y-1">
              {presets.map((preset) => (
                <button
                  key={preset.label}
                  onClick={() => handlePresetClick(preset)}
                  className={cn(
                    'w-full px-3 py-2 text-left text-sm rounded-md transition-colors',
                    activePreset === preset.label
                      ? 'bg-blue-50 text-blue-700'
                      : 'text-gray-700 hover:bg-gray-100'
                  )}
                >
                  {preset.label}
                </button>
              ))}
            </div>
            
            <div className="border-t border-gray-200 mt-2 pt-2">
              <p className="px-3 py-1 text-xs text-gray-500 font-medium">Personalizado</p>
              {/* Aquí iría un calendario más completo si se requiere */}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
```

---

### 4.3 Unit Filter (Jerárquico)

```tsx
// src/components/dashboard/UnitFilter.tsx
import React, { useState } from 'react';
import { ChevronDown, ChevronRight, Check } from 'lucide-react';
import { cn } from '@/utils/cn';
import { Button } from '../common/Button';

interface Unit {
  id: number;
  nombre: string;
  nivel: number;
  hijos?: Unit[];
}

interface UnitFilterProps {
  units: Unit[];
  selectedIds: number[];
  onChange: (ids: number[]) => void;
  className?: string;
}

export const UnitFilter: React.FC<UnitFilterProps> = ({
  units,
  selectedIds,
  onChange,
  className
}) => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleUnit = (id: number) => {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((i) => i !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  };

  const selectAll = () => {
    const allIds = units.flatMap((u) => [u.id, ...(u.hijos?.map((h) => h.id) || [])]);
    onChange(allIds);
  };

  const clearAll = () => {
    onChange([]);
  };

  const renderUnit = (unit: Unit, level: number = 0) => {
    const hasChildren = unit.hijos && unit.hijos.length > 0;
    const isSelected = selectedIds.includes(unit.id);
    const [expanded, setExpanded] = useState(level < 1);

    return (
      <div key={unit.id}>
        <div
          className={cn(
            'flex items-center gap-2 px-2 py-1.5 rounded-md cursor-pointer transition-colors',
            'hover:bg-gray-100',
            isSelected && 'bg-blue-50'
          )}
          style={{ paddingLeft: `${level * 16 + 8}px` }}
        >
          {hasChildren ? (
            <button
              onClick={() => setExpanded(!expanded)}
              className="p-0.5 hover:bg-gray-200 rounded"
            >
              {expanded ? (
                <ChevronDown className="w-4 h-4 text-gray-500" />
              ) : (
                <ChevronRight className="w-4 h-4 text-gray-500" />
              )}
            </button>
          ) : (
            <div className="w-5" />
          )}
          
          <button
            onClick={() => toggleUnit(unit.id)}
            className={cn(
              'flex-1 text-left text-sm flex items-center gap-2',
              isSelected ? 'text-blue-700 font-medium' : 'text-gray-700'
            )}
          >
            {isSelected && <Check className="w-4 h-4 text-blue-600" />}
            {unit.nombre}
          </button>
        </div>
        
        {hasChildren && expanded && (
          <div>
            {unit.hijos!.map((child) => renderUnit(child, level + 1))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className={cn('relative', className)}>
      <Button
        variant="secondary"
        onClick={() => setIsOpen(!isOpen)}
      >
        {selectedIds.length === 0
          ? 'Todas las unidades'
          : `${selectedIds.length} unidad${selectedIds.length > 1 ? 'es' : ''} selecionada${selectedIds.length > 1 ? 's' : ''}`}
      </Button>
      
      {isOpen && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setIsOpen(false)} />
          <div className="absolute right-0 mt-2 w-80 bg-white rounded-lg shadow-lg border border-gray-200 z-20 max-h-96 overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-2 border-b border-gray-200">
              <button onClick={selectAll} className="text-sm text-blue-600 hover:underline px-2">
                Seleccionar todas
              </button>
              <button onClick={clearAll} className="text-sm text-gray-600 hover:underline px-2">
                Limpiar
              </button>
            </div>
            
            <div className="overflow-y-auto p-2">
              {units.map((unit) => renderUnit(unit))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
```

---

## 5. Estado con Zustand

### 5.1 Auth Store

```typescript
// src/store/authStore.ts
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { authService } from '@/services/authService';

interface User {
  id: number;
  email: string;
  nombre: string;
  unidad_operativa_id: number;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  
  login: (email: string, password: string, captchaToken: string) => Promise<void>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email, password, captchaToken) => {
        set({ isLoading: true, error: null });
        try {
          const response = await authService.login(email, password, captchaToken);
          set({
            accessToken: response.access_token,
            isAuthenticated: true,
            isLoading: false
          });
          // Cargar usuario después del login
          const user = await authService.getCurrentUser();
          set({ user });
        } catch (error: any) {
          set({ 
            error: error.response?.data?.message || 'Login fallido',
            isLoading: false 
          });
          throw error;
        }
      },

      logout: async () => {
        try {
          await authService.logout();
        } finally {
          set({
            user: null,
            accessToken: null,
            isAuthenticated: false
          });
        }
      },

      refreshToken: async () => {
        try {
          const response = await authService.refreshToken();
          set({ accessToken: response.access_token });
        } catch {
          get().logout();
        }
      },

      clearError: () => set({ error: null })
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ 
        accessToken: state.accessToken,
        user: state.user,
        isAuthenticated: state.isAuthenticated 
      })
    }
  )
);
```

---

### 5.2 KPI Store

```typescript
// src/store/kpiStore.ts
import { create } from 'zustand';
import { kpiService } from '@/services/kpiService';

interface KPIDefinition {
  id: number;
  codigo: string;
  nombre: string;
  descripcion: string;
  formula: string;
  unidad_medida: string;
  tipo_grafico_default: string;
  activo: boolean;
}

interface KPIValue {
  fecha: string;
  valor: number;
  meta?: number;
  unidad?: string;
  variacion?: number;
}

interface KPIState {
  kpis: KPIDefinition[];
  selectedKPI: KPIDefinition | null;
  kpiValues: KPIValue[];
  isLoading: boolean;
  error: string | null;
  
  fetchKPIs: () => Promise<void>;
  selectKPI: (id: number) => Promise<void>;
  fetchKPIValues: (params: {
    fecha_inicio: string;
    fecha_fin: string;
    unidad_id?: number;
    agrupacion?: string;
  }) => Promise<void>;
  createKPI: (data: Partial<KPIDefinition>) => Promise<void>;
  updateKPI: (id: number, data: Partial<KPIDefinition>) => Promise<void>;
  deleteKPI: (id: number) => Promise<void>;
}

export const useKPIStore = create<KPIState>((set, get) => ({
  kpis: [],
  selectedKPI: null,
  kpiValues: [],
  isLoading: false,
  error: null,

  fetchKPIs: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await kpiService.getAll();
      set({ kpis: response.data.items, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  selectKPI: async (id) => {
    const kpi = get().kpis.find((k) => k.id === id);
    set({ selectedKPI: kpi || null });
  },

  fetchKPIValues: async (params) => {
    const { selectedKPI } = get();
    if (!selectedKPI) return;
    
    set({ isLoading: true, error: null });
    try {
      const response = await kpiService.getValues(selectedKPI.id, params);
      set({ kpiValues: response.data.valores, isLoading: false });
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
    }
  },

  createKPI: async (data) => {
    set({ isLoading: true, error: null });
    try {
      await kpiService.create(data);
      await get().fetchKPIs();
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  updateKPI: async (id, data) => {
    set({ isLoading: true, error: null });
    try {
      await kpiService.update(id, data);
      await get().fetchKPIs();
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  deleteKPI: async (id) => {
    set({ isLoading: true, error: null });
    try {
      await kpiService.delete(id);
      await get().fetchKPIs();
    } catch (error: any) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  }
}));
```

---

## 6. Hooks Personalizados

### 6.1 useChartData

```typescript
// src/hooks/useChartData.ts
import { useMemo } from 'react';
import { useKPIStore } from '@/store/kpiStore';

interface ChartDataPoint {
  fecha: string;
  valor: number;
  meta?: number;
  variacion?: number;
}

export const useChartData = (chartType: 'line' | 'bar' | 'pie' | 'area') => {
  const { selectedKPI, kpiValues, isLoading, error } = useKPIStore();

  const chartData = useMemo(() => {
    if (!kpiValues.length) return [];

    return kpiValues.map((item): ChartDataPoint => ({
      fecha: item.fecha,
      valor: item.valor,
      meta: item.meta,
      variacion: item.variacion
    }));
  }, [kpiValues]);

  const chartConfig = useMemo(() => {
    if (!selectedKPI) return null;

    const configs = {
      line: {
        dataKey: 'valor',
        stroke: '#3B82F6',
        name: selectedKPI.nombre
      },
      bar: {
        dataKey: 'valor',
        fill: '#3B82F6',
        name: selectedKPI.nombre
      },
      pie: {
        dataKey: 'valor',
        nameKey: 'fecha'
      },
      area: {
        dataKey: 'valor',
        fill: '#3B82F6',
        stroke: '#2563EB'
      }
    };

    return configs[chartType];
  }, [selectedKPI, chartType]);

  return {
    data: chartData,
    config: chartConfig,
    isLoading,
    error,
    hasData: chartData.length > 0
  };
};
```

---

## 7. Servicios API

### 7.1 API Instance

```typescript
// src/services/api.ts
import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '@/store/authStore';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json'
  },
  withCredentials: true
});

// Request interceptor - agregar token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().accessToken;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - manejar errores
api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config;
    
    // Token expirado - intentar refresh
    if (error.response?.status === 401 && originalRequest) {
      try {
        await useAuthStore.getState().refreshToken();
        const token = useAuthStore.getState().accessToken;
        if (token && originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return api(originalRequest);
        }
      } catch (refreshError) {
        useAuthStore.getState().logout();
        window.location.href = '/login';
      }
    }
    
    return Promise.reject(error);
  }
);
```

---

## 8. Páginas

### 8.1 Dashboard Page

```tsx
// src/pages/Dashboard.tsx
import React, { useEffect, useState } from 'react';
import { useKPIStore } from '@/store/kpiStore';
import { useFilterStore } from '@/store/filterStore';
import { Layout } from '@/components/layout/Layout';
import { KPICard } from '@/components/dashboard/KPICard';
import { DateRangePicker } from '@/components/dashboard/DateRangePicker';
import { UnitFilter } from '@/components/dashboard/UnitFilter';
import { LineChart } from '@/components/charts/LineChart';
import { BarChart } from '@/components/charts/BarChart';
import { Card } from '@/components/common/Card';

export const Dashboard: React.FC = () => {
  const { kpis, selectedKPI, fetchKPIs, selectKPI, fetchKPIValues, kpiValues, isLoading } = useKPIStore();
  const { units, selectedUnitIds, setDateRange, setSelectedUnits } = useFilterStore();
  const [dateRange, setDateRangeState] = useState({
    startDate: new Date(new Date().setMonth(new Date().getMonth() - 1)),
    endDate: new Date()
  });

  useEffect(() => {
    fetchKPIs();
  }, []);

  useEffect(() => {
    if (selectedKPI) {
      fetchKPIValues({
        fecha_inicio: dateRange.startDate.toISOString().split('T')[0],
        fecha_fin: dateRange.endDate.toISOString().split('T')[0],
        unidad_id: selectedUnitIds[0],
        agrupacion: 'mensual'
      });
    }
  }, [selectedKPI, dateRange, selectedUnitIds]);

  const activeKPIs = kpis.filter((k) => k.activo);

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header con filtros */}
        <div className="flex flex-wrap items-center gap-4">
          <h1 className="text-2xl font-bold text-gray-900">Dashboard de KPIs</h1>
          <div className="flex-1" />
          <DateRangePicker
            value={dateRange}
            onChange={setDateRangeState}
          />
          <UnitFilter
            units={units}
            selectedIds={selectedUnitIds}
            onChange={setSelectedUnits}
          />
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {activeKPIs.slice(0, 4).map((kpi) => (
            <KPICard
              key={kpi.id}
              title={kpi.nombre}
              value={kpiValues.find((v) => v)?.valor || 0}
              unit={kpi.unidad_medida}
              target={kpiValues.find((v) => v)?.meta}
              isLoading={isLoading}
              onClick={() => selectKPI(kpi.id)}
            />
          ))}
        </div>

        {/* Gráficos */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card title="Tendencia">
            {selectedKPI && (
              <LineChart
                data={kpiValues.map((v) => ({
                  fecha: v.fecha,
                  Valor: v.valor,
                  Meta: v.meta
                }))}
                xKey="fecha"
                yKeys={[
                  { key: 'Valor', color: '#3B82F6', name: 'Valor' },
                  { key: 'Meta', color: '#EF4444', name: 'Meta' }
                ]}
                isLoading={isLoading}
              />
            )}
          </Card>

          <Card title="Comparativa">
            {selectedKPI && (
              <BarChart
                data={kpiValues.map((v) => ({
                  período: v.fecha,
                  Valor: v.valor
                }))}
                xKey="período"
                yKey="Valor"
                isLoading={isLoading}
              />
            )}
          </Card>
        </div>
      </div>
    </Layout>
  );
};
```

---

*Documento generado para el proyecto de Tesis - KPI Platform*
