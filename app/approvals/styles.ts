// Shared look for the approvals page. Inline styles keep it to one file and
// survive any future CSS reset.

export const textStyle = {
  // Inputs and buttons do not inherit a font, so every style spreads this one.
  fontFamily: "system-ui, sans-serif",
  fontSize: 16,
  lineHeight: 1.5,
  color: "#1a1a1a",
} as const;

export const inputStyle = {
  ...textStyle,
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  padding: "10px 12px",
  border: "1px solid #767676",
  borderRadius: 6,
  marginTop: 6,
  marginBottom: 12,
} as const;

export const buttonStyle = {
  ...textStyle,
  minHeight: 44,
  padding: "10px 18px",
  borderRadius: 6,
  border: "1px solid #1a1a1a",
  background: "#1a1a1a",
  color: "#ffffff",
  cursor: "pointer",
} as const;

export const secondaryButtonStyle = {
  ...buttonStyle,
  background: "#ffffff",
  color: "#1a1a1a",
} as const;

export const alertStyle = { ...textStyle, color: "#b00020", marginTop: 0 } as const;

export const hintStyle = { ...textStyle, fontSize: 14, color: "#555", margin: "0 0 8px" } as const;

/** A disabled button has to look disabled, not only be one. */
export function buttonLook<T extends { background: string; color: string; minHeight: number }>(
  style: T,
  disabled: boolean,
): T | (T & { opacity: number; cursor: "not-allowed" }) {
  return disabled ? { ...style, opacity: 0.55, cursor: "not-allowed" } : style;
}
