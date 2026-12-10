type AsciiRuleProps = {
  pattern?: string;
  className?: string;
};

/** A divider typed out of characters, clipped to whatever width it is given. */
export function AsciiRule({ pattern = "-·", className = "text-line" }: AsciiRuleProps) {
  return (
    <div
      aria-hidden="true"
      className={`meta w-full select-none overflow-hidden whitespace-nowrap [contain:inline-size] leading-none tracking-normal ${className}`}
    >
      {pattern.repeat(Math.ceil(400 / pattern.length))}
    </div>
  );
}
