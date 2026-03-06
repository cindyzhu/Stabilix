interface MetricCardProps {
  title: string;
  value: string;
  subtitle?: string;
  color?: 'green' | 'yellow' | 'red' | 'blue' | 'gray';
}

const colorMap = {
  green: 'border-green-500 bg-green-50',
  yellow: 'border-yellow-500 bg-yellow-50',
  red: 'border-red-500 bg-red-50',
  blue: 'border-blue-500 bg-blue-50',
  gray: 'border-gray-300 bg-white',
};

export default function MetricCard({ title, value, subtitle, color = 'gray' }: MetricCardProps) {
  return (
    <div className={`border-l-4 rounded-lg p-4 shadow-sm ${colorMap[color]}`}>
      <div className="text-sm text-gray-500">{title}</div>
      <div className="text-2xl font-bold mt-1">{value}</div>
      {subtitle && <div className="text-xs text-gray-400 mt-1">{subtitle}</div>}
    </div>
  );
}
