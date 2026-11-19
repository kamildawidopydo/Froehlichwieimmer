import React from 'react';
import { ArrowRight } from 'lucide-react';

export default function PickButton({ onClick, testid, children = 'Passende Aktien entdecken' }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group mt-3 inline-flex w-fit items-center gap-1.5 rounded-full border border-[#FF6500]/35 px-4 py-1.5 text-[13.5px] font-semibold text-[#FF6500] transition-[background-color,color] duration-200 hover:bg-[#FF6500] hover:text-[#FFFFFF]"
      data-testid={testid}
    >
      {children}<ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
    </button>
  );
}
