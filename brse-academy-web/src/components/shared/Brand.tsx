import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" className="brse-logo" aria-label="BrSEgo">
      <svg
        className="brse-train"
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 40 40"
        width="40"
        height="40"
        fill="none"
        aria-hidden="true"
      >
        <path
          className="brse-rails"
          d="M13 32l-5 5.5M27 32l5 5.5M11 35h18"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <g className="brse-cab">
          <path
            className="brse-body"
            d="M5.5 24.5V14C5.5 5.4 10 2.5 20 2.5S34.5 5.4 34.5 14v10.5c0 4-2.8 6-6.5 6H12c-3.7 0-6.5-2-6.5-6Z"
            stroke="currentColor"
            strokeWidth="2.6"
          />
          <rect
            x="15.5"
            y="5"
            width="9"
            height="2.5"
            rx="1.25"
            fill="#E05A3A"
          />
          <path
            className="brse-glass"
            d="M8.2 16.8 9 12c.4-2 1.6-2.8 3.8-2.8h14.4c2.2 0 3.4.8 3.8 2.8l.8 4.8q.4 2.6-2.4 3.1a57 57 0 0 1-18.8 0q-2.8-.5-2.4-3.1Z"
            fill="currentColor"
          />
          <path
            className="brse-shine"
            d="M17 11h3l-6 7h-3zM22 11h1.5l-6 7H16z"
            fill="#94C6E6"
            opacity="0"
          />
          <g className="brse-lights" fill="#E05A3A">
            <circle cx="12" cy="25" r="2.25" />
            <circle cx="28" cy="25" r="2.25" />
          </g>
        </g>
      </svg>
      <span>
        BrSE<b>go</b>
      </span>
    </Link>
  );
}
