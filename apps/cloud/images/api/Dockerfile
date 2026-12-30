# Máy chủ API trong container. Chỉ có: một tệp API đã gộp, nội dung bài học, gói policy, lược đồ, và thư viện băm mật khẩu.
# Thư mục này do apps/cloud/build.ts dựng ra, không phải cả kho. Mật khẩu cơ sở dữ liệu không nằm trong ảnh, Worker đưa vào lúc bật.
FROM node:24.24.0-bookworm-slim
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3001
WORKDIR /app
COPY package.json package-lock.json ./
# Thư viện băm mật khẩu có sẵn bản dịch cho từng hệ điều hành, không cần chạy mã cài đặt nào.
RUN npm ci --omit=dev --ignore-scripts --no-audit --no-fund && npm cache clean --force
COPY app ./
USER node
EXPOSE 3001
# Node tự nhận SIGTERM để trả lời nốt rồi mới tắt.
CMD ["node", "--enable-source-maps", "apps/api/dist/server.mjs"]
