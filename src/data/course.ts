import type { CourseModule } from "../types";
import { m01 } from "./modules/m01";
import { m02 } from "./modules/m02";
import { m03 } from "./modules/m03";
import { m04 } from "./modules/m04";
import { m05 } from "./modules/m05";
import { m06 } from "./modules/m06";
import { m07 } from "./modules/m07";
import { m08 } from "./modules/m08";
import { m09 } from "./modules/m09";
import { m10 } from "./modules/m10";

/* The course registry. Adding a module = create src/data/modules/mNN-slug.ts
   and add it to this list; menu, locking, XP and progress pick it up. */
export const COURSE: CourseModule[] = [m01, m02, m03, m04, m05, m06, m07, m08, m09, m10];