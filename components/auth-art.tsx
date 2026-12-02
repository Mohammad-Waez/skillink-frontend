export function AuthArt({ title, text }: { title: string; text: string }) {
  return (
    <section className="auth-art">
      <div className="brand">
        <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden>
          <circle cx="14" cy="14" r="11" fill="none" stroke="#f0a22e" strokeWidth="3.5" />
          <path d="M14 7.5V14l4 2.5" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Skillink
      </div>
      <div>
        <h1>{title}</h1>
        <p style={{ marginTop: 14 }}>{text}</p>
      </div>
      <svg className="big-dial" viewBox="0 0 200 200" aria-hidden>
        <circle cx="100" cy="100" r="90" fill="none" stroke="#2b3878" strokeWidth="18" />
        <circle
          cx="100"
          cy="100"
          r="90"
          fill="none"
          stroke="#f0a22e"
          strokeWidth="18"
          strokeDasharray="300 266"
          transform="rotate(-90 100 100)"
        />
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          return (
            <line
              key={i}
              x1={100 + Math.sin(a) * 66}
              y1={100 - Math.cos(a) * 66}
              x2={100 + Math.sin(a) * (i % 3 === 0 ? 52 : 59)}
              y2={100 - Math.cos(a) * (i % 3 === 0 ? 52 : 59)}
              stroke="#7e88c7"
              strokeWidth="3"
              strokeLinecap="round"
            />
          );
        })}
      </svg>
    </section>
  );
}
