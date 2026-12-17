/** @type {import('next').NextConfig} */
const config = process.env.DOCKER_BUILD === "1" ? { output: "standalone" } : {};

export default config;
