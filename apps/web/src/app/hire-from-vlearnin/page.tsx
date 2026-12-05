import React from "react";
import type { Metadata } from "next";
import { HireFromVlearninClient } from "@/components/hire/HireFromVlearninClient";

export const metadata: Metadata = {
  title: "Hire From VLearnin | Pre-Trained Talent in Bengaluru",
  description:
    "Hire project-ready graduates trained in Power BI, Financial Modelling, AI Business Workflows, and Digital Marketing from VLearnin Academy, Bengaluru.",
};

export default function HireFromVlearninPage() {
  return <HireFromVlearninClient />;
}
