# Máy chấm trong container. Có khóa cơ sở dữ liệu nên không bao giờ chạy code học sinh: việc đó ở ảnh sandbox.
# Chạy thẳng mã nguồn như trên máy người dựng, không gộp tệp, để kết quả chấm không lệch. Thư mục này do apps/cloud/build.ts dựng ra.
FROM node:24.24.0-bookworm-slim
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY app ./
# Các gói của kho gọi nhau bằng tên, như npm workspaces.
RUN for one in packages/*/; do ln -s "../$one" "node_modules/$(basename "$one")"; done
USER node
EXPOSE 3002
CMD ["node", "apps/grader/src/main.ts"]
