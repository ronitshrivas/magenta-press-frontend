type BookLoaderProps = {
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
};

export function BookLoader({ size = "md", label = "Loading", className = "" }: BookLoaderProps) {
  return <span className={`book-loader book-loader-${size} ${className}`} role="status" aria-label={label}>
    <svg viewBox="0 0 48 42" aria-hidden="true" focusable="false">
      <path className="book-loader-base" d="M3.5 8.2c7-1.5 13.5.7 20.5 5.1 7-4.4 13.5-6.6 20.5-5.1v27c-7-1.3-13.5.8-20.5 5.1C17 36 10.5 33.9 3.5 35.2z" />
      <path className="book-loader-page book-loader-page-a" d="M24 13.3C17.1 9 10.7 7 4.8 8.3v25c6.4-1 12.7 1 19.2 5.1z" />
      <path className="book-loader-page book-loader-page-b book-loader-page-turn-right" d="M24 13.3C30.9 9 37.3 7 43.2 8.3v25c-6.4-1-12.7 1-19.2 5.1z" />
      <path className="book-loader-page book-loader-flip" d="M24 13.3C17.1 9 10.7 7 4.8 8.3v25c6.4-1 12.7 1 19.2 5.1z" />
      <path className="book-loader-spine" d="M24 13.3v25.1" />
      <path className="book-loader-lines" d="M8.7 14.3c4.5.1 8.4 1.4 11.8 3.4M8.7 19.5c4.5.1 8.4 1.4 11.8 3.4M39.3 14.3c-4.5.1-8.4 1.4-11.8 3.4M39.3 19.5c-4.5.1-8.4 1.4-11.8 3.4" />
    </svg>
    <span className="sr-only">{label}</span>
  </span>;
}
