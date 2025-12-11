import type { Metadata } from "next";

import { CopilotKitWrapper } from "./CopilotKitWrapper";
import "./globals.css";
import "@copilotkit/react-ui/styles.css";

export const metadata: Metadata = {
  title: "CopilotKit v1.50 Demo",
  description: "Demonstrating CopilotKit v1.50 features: Threads, useAgent v2, Zod schemas, and multi-agent support",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={"antialiased"}>
        <CopilotKitWrapper runtimeUrl="/api/copilotkit" agent="sample_agent">
          {children}
        </CopilotKitWrapper>
      </body>
    </html>
  );
}
