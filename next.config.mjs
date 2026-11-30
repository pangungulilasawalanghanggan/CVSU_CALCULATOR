const nextConfig = {
    reactStrictMode: true,
    experimental: {
        outputFileTracingIncludes: {
            "/api/grade": ["./build/grading", "./build/grading.exe", "./bin/grading", "./bin/grading.exe"],
            "/api/gwa": ["./build/grading", "./build/grading.exe", "./bin/grading", "./bin/grading.exe"],
        },
    },
};
export default nextConfig;
