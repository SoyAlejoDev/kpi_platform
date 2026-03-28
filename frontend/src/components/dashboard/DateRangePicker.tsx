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
          </div>
        </>
      )}
    </div>
  );
};
