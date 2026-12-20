#!/bin/sh
set -eu

# 启动前把已提交的 Prisma migration 应用到当前数据库
./node_modules/.bin/prisma migrate deploy

exec node dist/src/main.js
