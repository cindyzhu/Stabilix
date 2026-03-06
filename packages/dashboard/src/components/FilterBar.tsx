interface FilterBarProps {
  appId: string;
  onAppIdChange: (appId: string) => void;
  hours: number;
  onHoursChange: (hours: number) => void;
}

const timeOptions = [
  { label: '1h', value: 1 },
  { label: '6h', value: 6 },
  { label: '24h', value: 24 },
  { label: '7d', value: 168 },
];

export default function FilterBar({ appId, onAppIdChange, hours, onHoursChange }: FilterBarProps) {
  return (
    <div className="flex items-center gap-4 mb-6">
      <div className="flex items-center gap-2">
        <label className="text-sm text-gray-500">Project</label>
        <input
          type="text"
          value={appId}
          onChange={(e) => onAppIdChange(e.target.value)}
          className="border rounded px-3 py-1.5 text-sm w-40"
          placeholder="App ID"
        />
      </div>
      <div className="flex items-center gap-2">
        <label className="text-sm text-gray-500">Time Range</label>
        <div className="flex rounded border overflow-hidden">
          {timeOptions.map((opt) => (
            <button
              key={opt.value}
              onClick={() => onHoursChange(opt.value)}
              className={`px-3 py-1.5 text-sm border-r last:border-r-0 ${
                hours === opt.value
                  ? 'bg-blue-600 text-white'
                  : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
