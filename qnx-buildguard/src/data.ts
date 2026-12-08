export type Severity = 'error' | 'warning' | 'pass' | 'info'

export interface Finding {
  id: string
  title: string
  severity: Severity
  file: string
  line?: number
  code: string
  description: string
  why: string
  fix: string
  evidence: string
  simulated: boolean
}

export interface AuditCheck {
  id: string
  label: string
  status: 'passed' | 'warning' | 'failed'
  detail: string
  evidence: string
}

export interface DemoProject {
  id: string
  name: string
  description: string
  target: string
  sdp: string
  buildSystem: string
  compiler: string
  status: 'Needs attention' | 'Ready for review' | 'Review sample'
  updated: string
  files: Record<string, string>
  findings: Finding[]
  checks: AuditCheck[]
  console: string[]
}

const commonChecks: AuditCheck[] = [
  { id: 'files', label: 'Required build files', status: 'passed', detail: 'Expected project configuration files are present in the sample fixture.', evidence: 'CMakeLists.txt · qnx-toolchain.cmake' },
  { id: 'readme', label: 'Build instructions', status: 'warning', detail: 'The sample README does not clearly document every environment detail.', evidence: 'README.md · setup section' },
  { id: 'api', label: 'QNX-specific source references', status: 'passed', detail: 'Illustrative source includes QNX-specific headers.', evidence: 'src/main.c · #include <sys/neutrino.h>' },
]

const cleanChecks: AuditCheck[] = [
  { id: 'toolchain', label: 'Toolchain configuration', status: 'passed', detail: 'A compiler path is specified in this sample configuration.', evidence: 'qnx-toolchain.cmake · CMAKE_C_COMPILER' },
  { id: 'architecture', label: 'Target architecture', status: 'passed', detail: 'The configured target and sample toolchain profile agree.', evidence: 'config/build.conf · target=x86_64' },
  ...commonChecks.map((c) => ({ ...c, status: 'passed' as const, detail: c.id === 'readme' ? 'The sample README documents the SDK version, target, and build command.' : c.detail })),
]

const mixedChecks: AuditCheck[] = [
  { id: 'toolchain', label: 'Toolchain configuration', status: 'failed', detail: 'The configured compiler path points to a placeholder that cannot be resolved in the sample.', evidence: 'qnx-toolchain.cmake · line 8' },
  { id: 'architecture', label: 'Target architecture', status: 'warning', detail: 'The target is AArch64 while the sample build profile is labelled x86_64.', evidence: 'config/build.conf · lines 3–4' },
  ...commonChecks,
]

const cleanFindings: Finding[] = [
  { id: 'clean-pass-1', title: 'Compiler path is configured', severity: 'pass', file: 'qnx-toolchain.cmake', line: 8, code: 'set(CMAKE_C_COMPILER "$ENV{QNX_HOST}/usr/bin/qcc")', description: 'The sample configuration defines a compiler path using the QNX_HOST environment variable.', why: 'A defined compiler path helps make the build configuration reproducible across supported host setups.', fix: 'No action in this sample. Confirm the environment variable and compiler executable on the actual build host.', evidence: 'Fixture rule: compiler_path_present = true.', simulated: true },
  { id: 'clean-pass-2', title: 'Target profile is consistent', severity: 'pass', file: 'config/build.conf', line: 3, code: 'QNX_TARGET_ARCH=x86_64', description: 'The illustrative target setting matches the selected sample profile.', why: 'Target mismatches can cause confusing compile or link errors when headers and libraries differ by architecture.', fix: 'No action in this sample. Verify the intended target against your real QNX toolchain and target image.', evidence: 'Fixture rule: target_arch and profile_arch both equal x86_64.', simulated: true },
]

const mixedFindings: Finding[] = [
  { id: 'compiler-path', title: 'Compiler path appears unresolved', severity: 'error', file: 'qnx-toolchain.cmake', line: 8, code: 'set(CMAKE_C_COMPILER "/opt/qnx/bin/qcc")', description: 'The sample uses a hard-coded compiler path that does not match the declared QNX_HOST layout.', why: 'A missing or incorrect compiler path can stop CMake before compilation begins. The exact path varies by installation and host environment.', fix: 'Use the compiler path provided by the installed QNX SDP environment. Confirm the actual executable location before changing this setting.', evidence: 'Fixture rule: configured compiler path does not match the expected sample path.', simulated: true },
  { id: 'architecture-mismatch', title: 'Target architecture settings disagree', severity: 'warning', file: 'config/build.conf', line: 4, code: 'QNX_TARGET_ARCH=aarch64', description: 'The build profile is labelled x86_64 while the target setting is AArch64.', why: 'Architecture mismatches may lead to incompatible objects, libraries, or target assumptions.', fix: 'Choose the intended target architecture, then align the toolchain/profile settings and verify them with a real build.', evidence: 'Fixture rule: profile_arch = x86_64; target_arch = aarch64.', simulated: true },
  { id: 'readme-version', title: 'SDK version is missing from setup notes', severity: 'warning', file: 'README.md', line: 12, code: 'Build with the QNX toolchain configured on your host.', description: 'The sample documentation does not identify the exact SDP version or toolchain used.', why: 'Precise setup documentation makes a project easier for reviewers and collaborators to reproduce.', fix: 'Document the exact QNX SDP version, host environment, target (hardware or QEMU), toolchain, and build commands that you have actually tested.', evidence: 'Fixture rule: README metadata omits version and target fields.', simulated: true },
  { id: 'qnx-api', title: 'QNX-specific include detected', severity: 'pass', file: 'src/main.c', line: 2, code: '#include <sys/neutrino.h>', description: 'An illustrative source file references a QNX Neutrino API header.', why: 'This is a source-level clue that the sample is intended for QNX, but an include alone does not prove a successful build or runtime.', fix: 'No action in this sample. Verify the API use against the target SDP headers and compile on the configured toolchain.', evidence: 'Fixture rule: sample source includes a QNX-specific header.', simulated: true },
]

const complexChecks: AuditCheck[] = [
  { id: 'toolchain', label: 'Toolchain configuration', status: 'warning', detail: 'The sample has compiler configuration but does not declare its expected host environment.', evidence: 'qnx-toolchain.cmake · host setup comment' },
  { id: 'architecture', label: 'Target architecture', status: 'failed', detail: 'The selected library directory and target architecture disagree in this sample.', evidence: 'config/build.conf · lines 4–6' },
  { id: 'files', label: 'Required build files', status: 'passed', detail: 'The key build and configuration files are present in the fixture.', evidence: 'CMakeLists.txt · qnx-toolchain.cmake' },
  { id: 'readme', label: 'Build instructions', status: 'failed', detail: 'The sample documentation has no target, version, or reproducible build command.', evidence: 'README.md · setup section' },
  { id: 'api', label: 'QNX-specific source references', status: 'warning', detail: 'The sample source does not provide enough context to determine whether the intended API is used correctly.', evidence: 'src/worker.c · include section' },
]

const complexFindings: Finding[] = [
  { id: 'lib-arch', title: 'Library path conflicts with target profile', severity: 'error', file: 'CMakeLists.txt', line: 22, code: 'link_directories("${QNX_TARGET}/aarch64/lib")', description: 'The sample project selects an x86_64 target but references an AArch64 library directory.', why: 'Linking libraries for a different architecture can cause linker errors or produce an unusable target binary.', fix: 'Align the target profile and library directory. Confirm the actual QNX target filesystem layout before adjusting the path.', evidence: 'Fixture rule: target_arch = x86_64; library_arch = aarch64.', simulated: true },
  { id: 'docs-missing', title: 'Reproduction details are incomplete', severity: 'error', file: 'README.md', line: 1, code: '# Robotics Control Service\n\nBuild instructions coming soon.', description: 'The sample README does not provide the SDK version, target, toolchain, or build steps.', why: 'Reviewers need a clear path to reproduce the project and assess the real QNX integration.', fix: 'Add verified setup requirements and commands. Avoid documenting commands that have not been tested.', evidence: 'Fixture rule: required setup metadata is absent.', simulated: true },
  { id: 'host-env', title: 'Host environment requirement is unclear', severity: 'warning', file: 'qnx-toolchain.cmake', line: 5, code: 'set(QNX_HOST "$ENV{QNX_HOST}")', description: 'The sample assumes QNX_HOST is present but does not report what happens if the variable is missing.', why: 'Undocumented environment assumptions are a common source of first-run failures.', fix: 'Add a configure-time check with a helpful error message and document how the variable is established in the supported QNX setup.', evidence: 'Fixture rule: environment variable is referenced without an explicit guard.', simulated: true },
  { id: 'worker-api', title: 'API usage needs verification', severity: 'warning', file: 'src/worker.c', line: 3, code: '#include <pthread.h>', description: 'The available sample excerpt does not show a QNX-specific API or explain its platform assumptions.', why: 'POSIX-compatible code may be valid on QNX, but this excerpt alone is insufficient to verify that claim or prove a QNX build.', fix: 'Inspect the complete source and build against the actual QNX SDP; document any platform-specific assumptions.', evidence: 'Fixture rule: limited source evidence; no compiler execution performed.', simulated: true },
]

const filesClean: Record<string, string> = {
  'README.md': '# Sensor Hub QNX\n\n## Build environment\n- QNX SDP: 8.0 (sample metadata)\n- Target: x86_64 QEMU (sample metadata)\n- Toolchain: QNX qcc (verify locally)\n\n## Build\n```sh\ncmake -S . -B build -DCMAKE_TOOLCHAIN_FILE=qnx-toolchain.cmake\ncmake --build build\n```\n\n> Example documentation only. Verify commands on your installed environment.',
  'CMakeLists.txt': 'cmake_minimum_required(VERSION 3.21)\nproject(sensor_hub_qnx C)\n\nadd_executable(sensor-hub src/main.c)\n',
  'qnx-toolchain.cmake': 'set(CMAKE_SYSTEM_NAME QNX)\nset(CMAKE_C_COMPILER "$ENV{QNX_HOST}/usr/bin/qcc")\nset(CMAKE_C_FLAGS_INIT "-Vgcc_ntox86_64")\n',
  'src/main.c': '#include <stdio.h>\n#include <sys/neutrino.h>\n\nint main(void) {\n    puts("Sensor hub sample started");\n    return 0;\n}\n',
  'config/build.conf': 'QNX_SDP_VERSION=8.0\nQNX_TARGET_ARCH=x86_64\nBUILD_PROFILE=x86_64\n',
}

const filesMixed: Record<string, string> = {
  'README.md': '# Sensor Hub QNX\n\n## Build\nBuild with the QNX toolchain configured on your host.\n\n## Notes\nThis sample needs a more reproducible environment description.',
  'CMakeLists.txt': 'cmake_minimum_required(VERSION 3.21)\nproject(sensor_hub_qnx C)\n\ninclude(qnx-toolchain.cmake)\nadd_executable(sensor-hub src/main.c)\n',
  'qnx-toolchain.cmake': 'set(CMAKE_SYSTEM_NAME QNX)\nset(CMAKE_C_COMPILER "/opt/qnx/bin/qcc")\nset(CMAKE_C_FLAGS_INIT "-Vgcc_ntox86_64")\n',
  'src/main.c': '#include <stdio.h>\n#include <sys/neutrino.h>\n\nint main(void) {\n    puts("Sensor hub sample started");\n    return 0;\n}\n',
  'config/build.conf': 'QNX_SDP_VERSION=8.0\nBUILD_PROFILE=x86_64\nQNX_TARGET_ARCH=aarch64\n',
}

const filesComplex: Record<string, string> = {
  'README.md': '# Robotics Control Service\n\nBuild instructions coming soon.',
  'CMakeLists.txt': 'cmake_minimum_required(VERSION 3.21)\nproject(robotics_control C)\n\nlink_directories("${QNX_TARGET}/aarch64/lib")\nadd_executable(robot-control src/worker.c)\n',
  'qnx-toolchain.cmake': 'set(CMAKE_SYSTEM_NAME QNX)\nset(QNX_HOST "$ENV{QNX_HOST}")\nset(CMAKE_C_COMPILER "${QNX_HOST}/usr/bin/qcc")\n',
  'src/worker.c': '#include <pthread.h>\n#include <stdio.h>\n\nint main(void) {\n    puts("robot worker sample");\n    return 0;\n}\n',
  'config/build.conf': 'QNX_SDP_VERSION=8.0\nQNX_TARGET_ARCH=x86_64\nQNX_LIBRARY_ARCH=aarch64\n',
}

export const projects: DemoProject[] = [
  {
    id: 'sensor-hub-qnx', name: 'sensor-hub-qnx', description: 'A compact sensor ingestion service with a QNX-targeted sample build configuration.', target: 'x86_64 · QEMU sample', sdp: 'QNX SDP 8.0 · sample metadata', buildSystem: 'CMake', compiler: 'qcc · configured in fixture', status: 'Ready for review', updated: 'Today, 10:42 AM', files: filesClean, findings: cleanFindings, checks: cleanChecks, console: ['BuildGuard demo workspace initialized.', 'Loaded sample project: sensor-hub-qnx.', 'Fixture metadata loaded. No QNX compiler was invoked.'],
  },
  {
    id: 'robotics-control-service', name: 'robotics-control-service', description: 'A robotics service example with mismatched target settings and incomplete build notes.', target: 'AArch64 · fixture target', sdp: 'QNX SDP 8.0 · sample metadata', buildSystem: 'CMake', compiler: 'qcc · sample path needs review', status: 'Needs attention', updated: 'Today, 9:18 AM', files: filesMixed, findings: mixedFindings, checks: mixedChecks, console: ['BuildGuard demo workspace initialized.', 'Loaded sample project: robotics-control-service.', 'Fixture contains 1 error and 2 warnings.', 'No QNX compiler was invoked; findings are simulated.'],
  },
  {
    id: 'minimal-qnx-app', name: 'minimal-qnx-app', description: 'A minimal application fixture with library path and environment documentation gaps.', target: 'x86_64 · sample profile', sdp: 'QNX SDP 8.0 · sample metadata', buildSystem: 'CMake', compiler: 'qcc · not verified', status: 'Needs attention', updated: 'Yesterday, 4:06 PM', files: filesComplex, findings: complexFindings, checks: complexChecks, console: ['BuildGuard demo workspace initialized.', 'Loaded sample project: minimal-qnx-app.', 'Fixture contains 2 errors and 2 warnings.', 'No host environment or QNX target was accessed.'],
  },
]

export function getCounts(findings: Finding[]) {
  return {
    errors: findings.filter((f) => f.severity === 'error').length,
    warnings: findings.filter((f) => f.severity === 'warning').length,
    passed: findings.filter((f) => f.severity === 'pass').length,
    info: findings.filter((f) => f.severity === 'info').length,
  }
}
