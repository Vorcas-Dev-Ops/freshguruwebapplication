import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown } from 'lucide-react';

/**
 * Glassmorphic dropdown component.
 * Props:
 *  - options: Array<{ label: string, value: string }>
 *  - selected: string
 *  - onChange: (value: string) => void
 */
const RangeDropdown = ({ options, selected, onChange }) => {
  const [open, setOpen] = useState(false);
  const dropdownRef = useRef(null);

  const handleSelect = (value) => {
    onChange(value);
    setOpen(false);
  };

  // Close when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectedLabel = options.find((opt) => opt.value === selected)?.label || 'Select';

  return (
    <div className="relative inline-block w-48" ref={dropdownRef}>
      <button
        type="button"
        className="flex items-center justify-between w-full px-4 py-2.5 text-[13px] font-bold bg-white text-slate-700 border border-slate-200 hover:border-emerald-400 hover:text-emerald-700 hover:bg-emerald-50 rounded-xl shadow-sm transition-all outline-none focus:ring-4 focus:ring-emerald-500/10"
        onClick={() => setOpen(!open)}
        aria-haspopup="listbox"
        aria-expanded={open}
      >
        <span>{selectedLabel}</span>
        <ChevronDown className="w-4 h-4 ml-2" />
      </button>
      {open && (
        <ul
          className="absolute z-10 mt-2 w-full bg-white border border-slate-100 rounded-xl shadow-xl max-h-48 overflow-auto py-1.5 animate-in fade-in slide-in-from-top-2"
          role="listbox"
        >
          {options.map((opt) => (
            <li
              key={opt.value}
              className={`px-4 py-2.5 text-[13px] font-semibold cursor-pointer transition-colors ${
                opt.value === selected 
                  ? 'bg-emerald-50 text-emerald-700' 
                  : 'text-slate-600 hover:bg-slate-50 hover:text-emerald-600'
              }`}
              role="option"
              aria-selected={opt.value === selected}
              onClick={() => handleSelect(opt.value)}
            >
              {opt.label}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default RangeDropdown;
