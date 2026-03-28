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
  showGrid = true,
  showLegend = false,
  showValues = true,
  height = 300
}) => {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart
        data={data}
        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
      >
        {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" />}
        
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
              formatter={(value: number) => value?.toLocaleString() || ''}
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
