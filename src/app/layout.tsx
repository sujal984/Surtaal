import "@fontsource-variable/dm-sans";
import "./base.scss";
import "./performance.scss";
export const metadata = {
  title: "Surtaal • Instrument Studio",
  description:
    "Play tabla, Damru and 29 other instruments with touch or keyboard.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
