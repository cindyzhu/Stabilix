interface StackTraceProps {
  stack: string;
  title?: string;
}

export default function StackTrace({ stack, title = 'Stack Trace' }: StackTraceProps) {
  if (!stack) {
    return (
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="text-sm font-medium text-gray-600 mb-2">{title}</h3>
        <p className="text-sm text-gray-400">No stack trace available</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg p-4 shadow-sm">
      <h3 className="text-sm font-medium text-gray-600 mb-2">{title}</h3>
      <pre className="bg-gray-900 text-green-400 rounded p-4 text-xs overflow-x-auto leading-relaxed">
        {stack}
      </pre>
    </div>
  );
}
