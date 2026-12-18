import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Living Xmas Cozy Cafe",
  description:
    "An open, agent-assisted multiplayer 3D winter tavern — open a PR to expand the world.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="m-0 bg-stone-950 text-amber-50 antialiased">
        {children}
      </body>
    </html>
  );
}
