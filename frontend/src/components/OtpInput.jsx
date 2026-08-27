import { useRef } from "react";

const OtpInput = ({ value, onChange }) => {
  const refs = useRef([]);
  const digits = value.padEnd(6, " ").split("").slice(0, 6);
  const update = (index, next) => { const clean = next.replace(/\D/g, "").slice(-1); const result = digits.map((digit) => digit === " " ? "" : digit); result[index] = clean; onChange(result.join("")); if (clean) refs.current[index + 1]?.focus(); };
  const handleKeyDown = (index, event) => { if (event.key === "Backspace" && !digits[index]) refs.current[index - 1]?.focus(); };
  const handlePaste = (event) => { event.preventDefault(); onChange(event.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6)); };
  return <div className="otp-inputs" onPaste={handlePaste}>{digits.map((digit, index) => <input key={index} ref={(element) => { refs.current[index] = element; }} value={digit === " " ? "" : digit} onChange={(event) => update(index, event.target.value)} onKeyDown={(event) => handleKeyDown(index, event)} inputMode="numeric" maxLength={1} aria-label={`Verification digit ${index + 1}`} />)}</div>;
};

export default OtpInput;
