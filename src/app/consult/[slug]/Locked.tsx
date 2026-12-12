export function Locked({ title, text }: { title: string; text: string }) {
  return (
    <section className="mg-card mg-lock">
      <span className="ic">🔒</span>
      <h3 style={{ fontSize: 18 }}>{title}</h3>
      <p className="muted" style={{ margin: 0, maxWidth: 440 }}>{text}</p>
    </section>
  );
}
