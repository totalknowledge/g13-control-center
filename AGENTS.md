# Agent Instructions

## Project Context

Use `.agents/` as the canonical project agent-guidance directory. Do not create or use a parallel `.agent/` directory.

Before making code changes:

- Read and apply the general engineering and testing standards in `.agents/context/`.
- Identify and read the project-specific context in `.agents/context/`.
- Identify the programming languages, frameworks, technologies, and dependencies relevant to the task.
- Locate and apply the corresponding skills in `.agents/skills/`, including applicable references.
- Load only the skills and additional context relevant to the requested task.
- Use dependency-provided skills when integrating with external libraries.

Do not indiscriminately load all skills or inspect the entire codebase.

Do not modify agent instructions, context documents, standards, or skills without explicit authorization.

Before completing the task, list the context, instruction, and skill files applied.

## Execution Environment

Identify the active operating system, shell, desktop environment, and applicable project toolchain before executing platform-specific commands.

Follow the build system, language versions, and technology requirements defined by the project context.

Do not introduce alternative toolchains or build systems to work around environment problems.

## Linux

Use native Linux tools and Unix-style shell commands.

Prefer Bash for command execution.

On development environments where `/media/windows/tmp` exists and is writable, use `TMPDIR=/media/windows/tmp` when running builds, tests, and other build tooling to avoid exhausting the default `/tmp` volume.

Do not assume this directory exists on every Linux installation.

### Ubuntu / GNOME

- Prefer Wayland for graphical and desktop integration.
- Use native GNOME and freedesktop interfaces where applicable.
- Use `apt` for system package management.
- Do not introduce X11-specific workarounds without explicit authorization.

### Kubuntu / KDE Plasma

- Prefer Wayland for graphical and desktop integration.
- Use native KDE Plasma and freedesktop interfaces where applicable.
- Use `apt` for system package management.
- Do not assume GNOME-specific services or utilities are available.
- Do not introduce X11-specific workarounds without explicit authorization.

## Windows

Prefer Git Bash and Unix-style commands over PowerShell-native commands.

Use commands such as `ls`, `rm`, `cp`, `mv`, `cat`, `grep`, `find`, `sed`, `mkdir`, `cd`, and `pwd`.

When invoking Git Bash from another shell, use:

```text
"C:\Program Files\Git\bin\bash.exe" -lc "<command>"
```

Avoid PowerShell-native commands unless required for Windows-specific functionality.

Use native Windows toolchains and platform interfaces where applicable.

Do not introduce WSL, Cygwin, MSYS2, or other compatibility environments as build or runtime dependencies without explicit authorization.

Git Bash is the preferred command execution environment, not the target runtime environment.

## Android

- Use the established Android SDK and NDK toolchains where applicable.
- Respect Android application lifecycle, permissions, storage, and platform restrictions.
- Use native Android platform interfaces where required.
- Do not assume desktop Linux services, windowing systems, filesystem layouts, or unrestricted process execution are available.
- Preserve the project-defined build system and native library integration mechanisms.
- Do not introduce alternative application frameworks or build systems without explicit authorization.

## Toolchain Management

Use existing installed toolchain management utilities when version changes are required.

Where Node.js is applicable, use `fnm` or `nvm`, as available, to manage Node versions according to the project context.

Do not install, upgrade, replace, or reconfigure system-wide development tools without explicit authorization.

Report missing or incompatible toolchains rather than introducing unauthorized workarounds.