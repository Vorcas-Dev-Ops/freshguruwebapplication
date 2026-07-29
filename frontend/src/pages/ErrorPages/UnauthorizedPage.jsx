import React from 'react';
import { Link } from 'react-router-dom';

const UnauthorizedPage = () => {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50">
      <h1 className="text-5xl font-bold text-orange-500">401</h1>
      <p className="text-xl text-gray-600 mt-4 mb-8">Unauthorized. Please login to access this page.</p>
      <Link to="/login" className="px-6 py-3 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition">
        Go to Login
      </Link>
    </div>
  );
};

export default UnauthorizedPage;
