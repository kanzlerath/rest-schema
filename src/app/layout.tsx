import "@fontsource-variable/inter";
import "./globals.css";
export const metadata = {
  title: "Планеро — редактор зала",
  description: "Планировка зала и расстановка мебели",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
