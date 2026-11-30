const nextConfig = {
    reactStrictMode: true,
        outputFileTracingIncludes: {
            "/api/grade": ["./build/grading", "./build/grading.exe", "./bin/grading", "./bin/grading.exe"],
            "/api/gwa": ["./build/grading", "./build/grading.exe", "./bin/grading", "./bin/grading.exe"],
        },
};
export default nextConfig;
