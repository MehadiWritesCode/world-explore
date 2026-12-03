export const ErrorState = ({ message, onRetry }) => (
  <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4 text-center">
    <i className="fa-solid fa-triangle-exclamation text-5xl text-amber-500"></i>
    <h2 className="text-2xl font-semibold text-gray-200">
      Failed to load data
    </h2>
    <p className="text-gray-400 max-w-md">{message}</p>
    {onRetry && (
      <button
        onClick={onRetry}
        className="px-5 py-2 rounded-3xl bg-blue-600 hover:bg-blue-500 text-white"
      >
        <i className="fa-solid fa-rotate-right mr-2"></i>Try again
      </button>
    )}
  </div>
);
