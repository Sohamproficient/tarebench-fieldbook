import {writeFileSync} from "node:fs";
import {example} from "../src/session.mjs";
import {markdown} from "../src/report.mjs";
writeFileSync(new URL("../examples/practice.md",import.meta.url),markdown(example()));
