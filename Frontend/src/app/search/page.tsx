"use client";

import { Suspense } from 'react';
import SearchComponent from './SearchComponent';

export default function SearchPage() {
  return (
    <Suspense fallback={<div className="text-center p-10">Loading...</div>}>
      <SearchComponent />
    </Suspense>
  );
}
