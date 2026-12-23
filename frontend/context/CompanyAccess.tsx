"use client";

import { createContext } from "react";

export const CompanyAccess = createContext<"admin" | "hr" | null>(null);
