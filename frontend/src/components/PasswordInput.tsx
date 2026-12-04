import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

interface PasswordInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  required?: boolean;
  minLength?: number;
  showStrength?: boolean;
  id?: string;
  ariaLabel?: string;
}

function evaluateStrength(password: string): { score: number; label: string; barColor: string } {
  if (!password) {
    return { score: 0, label: '', barColor: 'bg-ivory-300' };
  }
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 1) return { score: 1, label: 'Weak', barColor: 'bg-burgundy' };
  if (score === 2) return { score: 2, label: 'Fair', barColor: 'bg-gold-600' };
  if (score === 3 || score === 4) return { score: 3, label: 'Strong', barColor: 'bg-forest-500' };
  return { score: 4, label: 'Excellent', barColor: 'bg-forest' };
}

export function PasswordInput({
  value,
  onChange,
  placeholder = '••••••••',
  required = false,
  minLength,
  showStrength = false,
  id,
  ariaLabel,
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);
  const strength = showStrength ? evaluateStrength(value) : null;

  return (
    <div>
      <div className="relative">
        <input
          id={id}
          aria-label={ariaLabel}
          type={visible ? 'text' : 'password'}
          required={required}
          minLength={minLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="luxury-input pr-10"
        />
        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? 'Hide password' : 'Show password'}
          className="absolute inset-y-0 right-0 flex items-center px-3 text-charcoal-400 hover:text-burgundy"
        >
          {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>

      {showStrength && strength && value.length > 0 && (
        <div className="mt-1.5 space-y-1">
          <div className="grid grid-cols-4 gap-1">
            {[1, 2, 3, 4].map((step) => (
              <div
                key={step}
                className={`h-1 rounded-full transition-colors ${
                  strength.score >= step ? strength.barColor : 'bg-ivory-200'
                }`}
              />
            ))}
          </div>
          <p className="text-[11px] font-medium text-charcoal-500">
            Password strength: <span className="font-semibold text-charcoal">{strength.label}</span>
          </p>
        </div>
      )}
    </div>
  );
}
