import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

interface TrendChartProps {
  data: { time: string; [key: string]: any }[];
  dataKey: string;
  title: string;
  color?: string;
  secondaryDataKey?: string;
  secondaryColor?: string;
}

export default function TrendChart({
  data,
  dataKey,
  title,
  color = '#3B82F6',
  secondaryDataKey,
  secondaryColor = '#9CA3AF',
}: TrendChartProps) {
  return (
    <div className="bg-white rounded-lg p-4 shadow-sm">
      <h3 className="text-sm font-medium text-gray-600 mb-3">{title}</h3>
      <ResponsiveContainer width="100%" height={250}>
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis
            dataKey="time"
            fontSize={12}
            tickFormatter={(val) => {
              const d = new Date(val);
              return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`;
            }}
          />
          <YAxis fontSize={12} />
          <Tooltip
            labelFormatter={(val) => new Date(val).toLocaleString('zh-CN')}
          />
          <Line
            type="monotone"
            dataKey={dataKey}
            stroke={color}
            strokeWidth={2}
            dot={false}
          />
          {secondaryDataKey && (
            <Line
              type="monotone"
              dataKey={secondaryDataKey}
              stroke={secondaryColor}
              strokeWidth={1}
              dot={false}
              strokeDasharray="5 5"
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
