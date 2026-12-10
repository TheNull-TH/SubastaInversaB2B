import React, { useState, useEffect } from 'react';

interface BidCountdownTimerProps {
  deadline: number;
}

export function BidCountdownTimer({ deadline }: BidCountdownTimerProps): React.ReactElement {
  const [timeLeft, setTimeLeft] = useState(deadline - Date.now());

  useEffect(() => {
    const interval = setInterval(() => {
      const diff = deadline - Date.now();
      setTimeLeft(Math.max(0, diff));
    }, 1000);
    return () => clearInterval(interval);
  }, [deadline]);

  const hours = Math.floor(timeLeft / 3600000);
  const minutes = Math.floor((timeLeft % 3600000) / 60000);
  const seconds = Math.floor((timeLeft % 60000) / 1000);

  const isUrgent = hours < 1 && minutes < 1;
  const isWarning = hours < 1 && minutes < 30;

  const colorClass = isUrgent ? 'text-red-700' : isWarning ? 'text-amber-600' : 'text-blue-900';
  const bgColor = isUrgent ? 'bg-red-50 border-red-200' : isWarning ? 'bg-amber-50 border-amber-200' : 'bg-blue-50 border-blue-200';

  return (
    <div className={`p-3 rounded-lg border ${bgColor}`}>
      <div className={`font-mono text-2xl font-bold tabular-nums center-triangle-angles ${colorClass}`}>
        {String(hours).padStart(2, '0')}:{String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
      </div>
    </div>
  );
}