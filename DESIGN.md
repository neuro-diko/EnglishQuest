---
name: EnglishQuest
description: "Воздушный личный кабинет для изучения английского"
colors:
  blue: "#275bfb"
  blue-hover: "#1949db"
  bg: "#f7f8fa"
  panel: "#fff"
  text: "#222630"
  muted: "#747985"
  line: "#eceef2"
  lavender: "#ede9fc"
  mint: "#e2f5e9"
  peach: "#ffe8dc"
  yellow: "#fff3cf"
typography:
  display:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "39px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.035em"
  title:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "24px"
    fontWeight: 800
    lineHeight: 1.16
  body:
    fontFamily: "Manrope, Arial, sans-serif"
    fontWeight: 500
    lineHeight: 1.65
  label:
    fontFamily: "Manrope, Arial, sans-serif"
    fontSize: "12px"
    fontWeight: 700
    lineHeight: 1.4
rounded:
  panel: "28px"
  stat: "21px"
  field: "14px"
  tag: "9px"
  button: "50px"
spacing:
  compact: "12px"
  control: "15px"
  gap: "22px"
  panel: "28px"
  main: "42px"
components:
  button-primary:
    backgroundColor: "{colors.blue}"
    textColor: "{colors.panel}"
    rounded: "{rounded.button}"
    padding: "12px 21px"
  button-primary-hover:
    backgroundColor: "{colors.blue-hover}"
  button-secondary:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
    rounded: "{rounded.button}"
    padding: "12px 21px"
  panel:
    backgroundColor: "{colors.panel}"
    rounded: "{rounded.panel}"
    padding: "28px"
  field:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.text}"
    rounded: "{rounded.field}"
    padding: "12px 15px"
---
# Design
Operate mode. Воздушный светлый кабинет, синий #275BFB, текст #20242C, фон #F7F8FA. Пастельные лаванда #ECE8FF, мята #DFF5E9, персик #FFE9DD, жёлтый #FFF3CC. Скругления 28px, кнопки-пилюли, SVG Lucide. Крупная типографика, спокойная навигация слева, асимметричная bento-сетка. Mobile-first: 375 / 768 / 1440px. Тёмная тема через data-theme. Все данные реальные; стартовые показатели нулевые.

## Implementation tokens

The frontmatter records the current values in `src/style.css`; these supersede approximate palette values in the original brief above. Manrope supports Cyrillic and Latin. The desktop sidebar is 232px; the main gutter is 42px. At 1190px the sidebar becomes 205px; at 768px navigation becomes a drawer below a 64px header. At 650px the main gutter becomes 18px, the dashboard stacks, and secondary learning copy grows to 12px. At 1500px the main gutter becomes 65px. Reduced motion disables decorative animation and minimizes transitions. Dark mode follows the same semantic CSS variables via `data-theme=dark`.
