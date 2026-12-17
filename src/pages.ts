import type { ComponentType } from "react";
import { type Id } from "./routes";
import { benefits } from "./benefits";
import { checks } from "./checks";
import { demand } from "./demand";
import { payments } from "./payments";
export const pages: Partial<Record<Id, ComponentType>> = {
  ...benefits,
  ...checks,
  ...demand,
  ...payments,
};
