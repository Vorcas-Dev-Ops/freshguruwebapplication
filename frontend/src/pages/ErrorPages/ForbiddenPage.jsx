import React from 'react';
import { Link } from 'react-router-dom';

const ForbiddenPage = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <h1 className="text-5xl font-bold text-red-500">403</h1>
      <p className="text-xl text-gray-600 mt-4 mb-8">Forbidden. You do not have permission to access this resource.</p>
      <Link to="/" className="px-6 py-3 bg-red-500 text-white rounded-lg hover:bg-red-600 transition">
        Go to Dashboard
      </Link>
    </div>
  );
};

export default ForbiddenPage;
