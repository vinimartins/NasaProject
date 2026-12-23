import { Container, Content } from "./styles";
import { usePrefs } from "../../preferences";

const btn = (active: boolean): React.CSSProperties => ({
  border: "1px solid var(--border-strong)",
  background: active ? "var(--accent)" : "transparent",
  color: active ? "var(--panel-strong)" : "var(--text-body)",
  borderRadius: 999, padding: "4px 12px", cursor: "pointer",
  fontSize: 13, fontWeight: 700,
});

export function Header() {
  const { lang, theme, setLang, setTheme, t } = usePrefs();
  return (
    <Container>
      <Content>
        <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap", marginBottom: 8 }}>
          <div role="group" aria-label={t("language")} style={{ display: "flex", gap: 4 }}>
            <button type="button" style={btn(lang === "pt")} aria-pressed={lang === "pt"} onClick={() => setLang("pt")}>PT</button>
            <button type="button" style={btn(lang === "en")} aria-pressed={lang === "en"} onClick={() => setLang("en")}>EN</button>
          </div>
          <div role="group" aria-label={t("theme")} style={{ display: "flex", gap: 4 }}>
            <button type="button" style={btn(theme === "dark")} aria-pressed={theme === "dark"} onClick={() => setTheme("dark")}>🌙 Dark</button>
            <button type="button" style={btn(theme === "light")} aria-pressed={theme === "light"} onClick={() => setTheme("light")}>☀️ Light</button>
          </div>
        </div>
        <p className="eyebrow">{t("liveData")}</p>
        <h1>Near-Earth Asteroids Tracker</h1>
        <span className="lede">{t("lede")}</span>
        <div className="meta" aria-label={t("projectSummary")}>
          <span>React + TypeScript</span>
          <span>{t("interactiveRadar")}</span>
          <span>{t("orbitalDetails")}</span>
          <a className="demo-link" href={`${process.env.PUBLIC_URL || ""}/demo.html`}>
            {t("demo")}
          </a>
        </div>
      </Content>
    </Container>
  );
}
