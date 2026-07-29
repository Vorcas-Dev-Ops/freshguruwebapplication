import React from 'react';

const ServerErrorPage = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <h1 className="text-6xl font-bold text-red-600">500</h1>
      <p className="text-xl text-gray-600 mt-4 mb-8">Internal Server Error. Something went wrong on our end.</p>
      <button 
        onClick={() => window.location.reload()} 
        className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
      >
        Refresh Page
      </button>
    </div>
  );
};

export default ServerErrorPage;
