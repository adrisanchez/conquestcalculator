import './NumberStepper.css';

interface NumberStepperProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  disabled?: boolean;
  error?: boolean;
  onChange: (next: number) => void;
}

export function NumberStepper({
  id,
  label,
  value,
  min,
  max,
  step = 1,
  disabled = false,
  error = false,
  onChange,
}: NumberStepperProps) {
  const handleDecrement = () => {
    if (disabled) return;
    onChange(Math.max(min, value - step));
  };

  const handleIncrement = () => {
    if (disabled) return;
    onChange(Math.min(max, value + step));
  };

  const handleInputChange = (raw: string) => {
    const parsed = Number.parseInt(raw, 10);
    if (Number.isNaN(parsed)) {
      onChange(min);
      return;
    }
    onChange(Math.max(min, Math.min(max, parsed)));
  };

  return (
    <div
      className={`number-stepper ${disabled ? 'number-stepper--disabled' : ''} ${
        error ? 'number-stepper--error' : ''
      }`}
    >
      <button
        type="button"
        className="number-stepper__btn"
        aria-label={`Reducir ${label}`}
        disabled={disabled || value <= min}
        onClick={handleDecrement}
      >
        −
      </button>
      <input
        id={id}
        type="number"
        className="number-stepper__input"
        value={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onChange={(e) => handleInputChange(e.target.value)}
      />
      <button
        type="button"
        className="number-stepper__btn"
        aria-label={`Aumentar ${label}`}
        disabled={disabled || value >= max}
        onClick={handleIncrement}
      >
        +
      </button>
    </div>
  );
}

