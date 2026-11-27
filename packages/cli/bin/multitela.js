#!/usr/bin/env node
import { run } from "../src/index.js";

process.exitCode = await run(process.argv.slice(2), { cwd: process.cwd(), out: console.log, err: console.error });
