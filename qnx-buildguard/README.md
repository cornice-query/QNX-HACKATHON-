# QNX BuildGuard

QNX BuildGuard is a classical-light-theme, interactive website prototype for a QNX 8.0 build and compatibility auditing workflow. It is built with React, TypeScript, Vite, and Lucide icons and is ready to deploy to Vercel as a static frontend.

## Important demo limitation

**The current website uses built-in sample fixtures.** It does not access local files, discover an installed QNX SDP, invoke `qcc`, run CMake against a QNX toolchain, launch QEMU, or validate hardware. All displayed project findings are explicitly identified as simulated. A genuine QNX host-tool integration must be implemented and tested separately.

## Features

- Landing page and interactive sample workspace
- Three selectable sample project fixtures
- Configuration audit results with expandable evidence
- Searchable/filterable diagnostic findings
- Example source/configuration file explorer
- Downloadable JSON and Markdown diagnostic reports
- Copyable current report summary
- Documentation explaining implemented and unimplemented behavior
- Responsive layouts and accessible interaction states

## Local development

Requirements: Node.js 20+ (Node.js 22 recommended).

```bash
npm install
npm run dev
```

Vite prints the local URL in your terminal, usually `http://localhost:5173`.

## Production build

```bash
npm run build
npm run preview
```

The build output is written to `dist/`.

## Deploy to Vercel

1. Push this project folder to a public GitHub repository.
2. In Vercel, choose **Add New → Project** and import the repository.
3. Keep the framework preset as **Vite**. Vercel should detect the defaults.
4. Build command: `npm run build`.
5. Output directory: `dist`.
6. Select **Deploy** and open the resulting `.vercel.app` URL.

No environment variables are required.

## Project structure

```text
qnx-buildguard/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tsconfig.app.json
├── tsconfig.node.json
├── LICENSE
└── src/
    ├── App.tsx
    ├── data.ts
    ├── main.tsx
    └── styles.css
```

## License

MIT. See `LICENSE`.
