import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Annotate — Image Annotation Studio",
  description: "A Roboflow-style image annotation tool",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-panel-bg">{children}</body>
    </html>
  );
}
