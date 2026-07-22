#!/bin/sh
export PATH=/Users/luka/.local/node22/bin:$PATH
cd /Users/luka/toggl-focus-prototype
exec npm run dev -- --port 5173 --strictPort
