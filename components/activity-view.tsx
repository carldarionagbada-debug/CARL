'use client';

import React from 'react';
import {TransactionHistoryFeed} from './transaction-history-feed';

interface ActivityViewProps {
  onSelectToken?: (tokenId: string) => void;
}

export function ActivityView({onSelectToken}: ActivityViewProps) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#111111] dark:text-[#F4F4F5] tracking-tight">
          Activity
        </h1>
        <p className="text-sm text-[#71717A] dark:text-[#A1A1AA] mt-0.5">
          Recent crypto transfers, swaps, and purchases across your wallet assets.
        </p>
      </div>

      <TransactionHistoryFeed
        title=""
        showFilters
        onSelectToken={onSelectToken}
      />
    </div>
  );
}
