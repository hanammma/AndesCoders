/** @type {import('next').NextConfig} */
const nextConfig = {
  // El modelo ONNX pesa ~11 MB: que el navegador lo guarde en caché.
  async headers() {
    return [{ source: "/modelo.onnx", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] }];
  },
};
export default nextConfig;
